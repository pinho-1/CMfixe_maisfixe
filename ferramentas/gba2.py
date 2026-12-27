# alturas estimadas (GlobalBuildingAtlas LoD1) para os edifícios do jogo
import pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow as pa, json, pickle, shapely, collections
f=pq.ParquetFile('/home/user/data/gba.parquet'); W,S,E,N=-7.0850,39.0040,-7.0480,39.0260; keep=[]
for g in range(f.metadata.num_row_groups):
    m=f.metadata.row_group(g); s={m.column(j).path_in_schema:m.column(j).statistics for j in range(m.num_columns)}
    if s['bbox.xmin'].min>E or s['bbox.xmax'].max<W or s['bbox.ymin'].min>N or s['bbox.ymax'].max<S: continue
    keep.append(g)
print(len(keep)); R=[]
for g in keep:
    t=f.read_row_group(g); b=t['bbox'].combine_chunks(); x=b.field('xmin'); y=b.field('ymin')
    mk=pc.and_(pc.and_(pc.greater(x,W),pc.less(x,E)),pc.and_(pc.greater(y,S),pc.less(y,N))); R+=t.filter(mk).drop(['bbox']).to_pylist()
print(len(R), collections.Counter(r['source'] for r in R)); pickle.dump(R,open('/home/user/data/gba.pkl','wb'))
import numpy as np; h=np.array([r['height'] for r in R]); print(np.percentile(h,[1,5,25,50,75,90,95,99,100]).round(1))
