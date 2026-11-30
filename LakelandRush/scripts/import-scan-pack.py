"""Install only known and hash-verified assets from the user-uploaded scan package.
Run from LakelandRush before the Vite Pages build. No ZIP-provided code is executed."""
from pathlib import Path
import zipfile, hashlib, json, struct
ROOT=Path(__file__).resolve().parent.parent
PACK=ROOT/'references/LakelandRush_scan_integration.zip'
DEST=ROOT/'public/regions/windermere/scans'
EXPECTED='3ce25b259949b80f96ccc21245c4517ded6fd811241d7e95f638015a350b61c2'
assert hashlib.sha256(PACK.read_bytes()).hexdigest()==EXPECTED, 'Unexpected scan archive SHA256'
assets={
 'ambleside_roman_fort.glb',
 'ambleside_roman_fort_strong-room.glb',
 'bridge_house.glb',
 'bridge_house_registered_preview.glb',
 'high_sweden_bridge.glb',
 'old_coffemaker_and_tray_animated.glb',
 'peregrine_falcon_falco_peregrinus.glb',
}
with zipfile.ZipFile(PACK) as z:
    assert z.testzip() is None
    registration=json.loads(z.read('registration.json'))
    entries={row['file']:row for row in registration['results'] if row.get('outputBytes')}
    assert set(entries)==assets-{'bridge_house_registered_preview.glb'}
    data={}
    for name in sorted(assets):
        blob=z.read('assets/'+name)
        magic,version,length=struct.unpack_from('<4sII',blob)
        assert magic==b'glTF' and version==2 and length==len(blob), name
        if name in entries:
            row=entries[name]
            assert row['outputBytes']==len(blob) and hashlib.sha256(blob).hexdigest()==row['sha256'], name
            assert 'CC-BY-4.0' in row['source']['license'], name
        data['assets/'+name]=blob
    for name in ['registration.json','ATTRIBUTION.md','review.html','review.js']:
        data[name]=z.read(name)
    # Bundle the viewer with the same installed Three.js as the game, not a CDN.
    data['review.html']=data['review.html'].replace(b'local asset QA',b'3D scan review').replace(b'src="./review.js"',b'src="./review.bundle.js"')
    for name,blob in data.items():
        path=DEST/name
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes(blob)
print(f'Installed {len(assets)} GLB files in {DEST}. Geographic approval remains provisional.')

# Optional corrected Bridge House package, uploaded by the owner. Never activate the
# corrupted earlier asset. Exact hashes were verified against the local original.
FIX=ROOT/'references/Bridge_House_UV_Fix_Low.zip'
target=DEST/'assets/bridge_house_uv_fixed_low.glb'
if FIX.exists():
    assert hashlib.sha256(FIX.read_bytes()).hexdigest()=='e79a547a09897ff94de215affe6737eeee89b81ad5f30255be0587615c4c4972'
    with zipfile.ZipFile(FIX) as z:
        assert z.namelist()==['bridge_house_uv_fixed_low.glb']
        blob=z.read('bridge_house_uv_fixed_low.glb')
    assert hashlib.sha256(blob).hexdigest()=='d7c2e17dcc547128e624355595a97562beb5fe1ea99b85f02cae15cd043f19ff'
    magic,version,length=struct.unpack_from('<4sII',blob)
    assert magic==b'glTF' and version==2 and length==len(blob)
    target.write_bytes(blob)
    print('Installed UV-preserving corrected Bridge House (156485 triangles).')
else:
    target.unlink(missing_ok=True)
