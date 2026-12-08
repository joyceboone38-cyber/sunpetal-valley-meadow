#!/usr/bin/env python3
"""Downscale oversized textures inside GLB files (lossless for the game: its loader caps model textures at 512)."""
import struct,json,io,sys,os
from PIL import Image
CAP=int(os.environ.get('CAP','512'))
def shrink(path,write):
    d=open(path,'rb').read()
    if d[:4]!=b'glTF':return None
    L=struct.unpack('<I',d[12:16])[0];js=json.loads(d[20:20+L]);off=20+L
    if off>=len(d):return None
    l2,t=struct.unpack('<II',d[off:off+8]);bl=d[off+8:off+8+l2]
    imgs=js.get('images',[]);bvs=js['bufferViews'];repl={}
    for im in imgs:
        if 'bufferView' not in im:continue
        bi=im['bufferView'];v=bvs[bi];data=bl[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
        try:i=Image.open(io.BytesIO(data));i.load()
        except Exception:continue
        if max(i.size)<=CAP:continue
        s=CAP/max(i.size);n=(max(1,round(i.size[0]*s)),max(1,round(i.size[1]*s)))
        r=i.resize(n,Image.LANCZOS);buf=io.BytesIO()
        if im.get('mimeType')=='image/jpeg' and r.mode in('RGB','L'):r.convert('RGB').save(buf,'JPEG',quality=84,optimize=True)
        else:r.save(buf,'PNG',optimize=True)
        if buf.tell()<len(data):repl[bi]=buf.getvalue()
    if not repl:return (len(d),len(d))
    out=bytearray();new=[]
    for k,v in enumerate(bvs):
        data=repl.get(k,bl[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])
        while len(out)%4:out.append(0)
        nv=dict(v);nv['byteOffset']=len(out);nv['byteLength']=len(data);new.append(nv);out+=data
    while len(out)%4:out.append(0)
    js['bufferViews']=new;js['buffers'][0]['byteLength']=len(out)
    j=json.dumps(js,separators=(',',':')).encode()
    while len(j)%4:j+=b' '
    total=12+8+len(j)+8+len(out)
    res=b'glTF'+struct.pack('<II',2,total)+struct.pack('<I',len(j))+b'JSON'+j+struct.pack('<I',len(out))+b'BIN\x00'+bytes(out)
    if write:open(path,'wb').write(res)
    return (len(d),len(res))
if __name__=='__main__':
    write=sys.argv[1]=='write';a=b=0;n=0
    for p in sys.argv[2:]:
        r=shrink(p,write)
        if r:a+=r[0];b+=r[1];n+=1
    print(n,'files',a//1024//1024,'MB ->',b//1024//1024,'MB')
