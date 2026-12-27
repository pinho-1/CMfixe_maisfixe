import sys,os,time
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq
from urllib.parse import urlparse
p=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
f=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=p,tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt'))
R='overturemaps-us-west-2/release/2026-12-16.0/'
W,S,E,N=-7.115,38.985,-7.035,39.045
b=pc.field('bbox')
flt=(pc.field('bbox','xmin')<E)&(pc.field('bbox','xmax')>W)&(pc.field('bbox','ymin')<N)&(pc.field('bbox','ymax')>S)
for t in sys.argv[1:]:
    t0=time.time()
    d=ds.dataset(R+t,filesystem=f,format='parquet')
    tb=d.to_table(filter=flt)
    o='/home/user/data/'+t.split('type=')[1]+'.parquet'
    pq.write_table(tb,o); print(t,tb.num_rows,round(time.time()-t0),flush=True)
