# python3 sheet.py saida.jpg colunas a.jpg b.jpg ... : folha de contacto
import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);im=[Image.open(x).convert('RGB') for x in f];w=int(1900/c);h=int(im[0].height*w/im[0].width);S=Image.new('RGB',(w*c,h*((len(im)+c-1)//c)))
for i,x in enumerate(im):S.paste(x.resize((w,h),Image.BILINEAR),((i%c)*w,(i//c)*h))
S.save(o,quality=88)
