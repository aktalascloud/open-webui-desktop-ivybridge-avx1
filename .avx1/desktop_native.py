"""Reuse the exact qualified PTY binaries for renderer-only changes."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import urllib.request
import subprocess
from common import ROOT, WORK, sha256, write_json


def restore_from_installer(reference, cache, token):
    repository = reference['repository']
    endpoint = f'https://api.github.com/repos/{repository}/releases/latest'
    headers = {'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json',
               'User-Agent': 'qualified-native-reuse'}
    with urllib.request.urlopen(urllib.request.Request(endpoint, headers=headers), timeout=60) as response:
        release = json.load(response)
    asset, = [item for item in release['assets'] if item['name'] == 'Open-WebUI-AVX1-Setup.exe']
    base = f'https://github.com/{repository}/releases/download/'
    url = base + release['tag_name'] + '/Open-WebUI-AVX1-Setup.exe'
    if release['draft'] or asset['state'] != 'uploaded' or asset['browser_download_url'] != url:
        raise RuntimeError('Unexpected qualified installer origin')
    installer = WORK / 'native-reference.exe'
    payload = WORK / 'native-reference.7z'
    with urllib.request.urlopen(url, timeout=120) as response, installer.open('wb') as stream:
        shutil.copyfileobj(response, stream)
    if installer.stat().st_size != asset['size'] or asset['digest'] != 'sha256:' + sha256(installer):
        raise RuntimeError('Qualified installer digest differs')
    seven_zip = shutil.which('7z') or str(Path(os.environ['ProgramFiles']) / '7-Zip/7z.exe')
    with payload.open('wb') as stream:
        subprocess.run([seven_zip, 'e', '-so', installer, r'$PLUGINSDIR\app-64.7z'],
                       stdout=stream, check=True)
    cache.mkdir(exist_ok=True)
    prefix = 'resources/app.asar.unpacked/node_modules/node-pty/build/Release/'
    for name, digest in reference['files'].items():
        data = subprocess.check_output([seven_zip, 'e', '-so', payload, prefix + name])
        if hashlib.sha256(data).hexdigest() != digest:
            raise RuntimeError('Installer native binary checksum differs')
        (cache / name).write_bytes(data)


def restore():
    reference=json.loads((ROOT/'.avx1/desktop-native-reference.json').read_text('utf-8'))
    canonical=lambda path:hashlib.sha256(path.read_text('utf-8').encode()).hexdigest()
    actual = (canonical(ROOT/'package.json'), canonical(ROOT/'package-lock.json'))
    accepted = {(item['package_json_sha256'], item['package_lock_sha256'])
                for item in (reference, *reference.get('compatible_package_pairs', []))}
    if actual not in accepted:
        raise RuntimeError('Native ABI/dependency inputs changed; review a new native build')
    names={'pty.node','conpty.node','conpty_console_list.node','winpty.dll','winpty-agent.exe'}
    if set(reference['files'])!=names:raise RuntimeError('Unknown native reference inventory')
    cache=ROOT/'.avx1-native-cache'
    valid=lambda:all((cache/name).is_file() and not (cache/name).is_symlink()
        and sha256(cache/name)==digest for name,digest in reference['files'].items())
    if not valid():
        token=os.environ.get('GITHUB_TOKEN')
        if not token:raise RuntimeError('Qualified native cache missing; provide the reference artifact read token')
        restore_from_installer(reference, cache, token)
        if not valid():raise RuntimeError('Qualified native cache incomplete')
    target=ROOT/'node_modules/node-pty/build/Release';target.mkdir(parents=True,exist_ok=True)
    for name in names:shutil.copyfile(cache/name,target/name)
    write_json(cache/'reference-complete.json',reference)
    return {'status':'reused qualified source-built binaries; not recompiled','reference':reference}
