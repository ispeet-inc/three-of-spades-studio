import sys
from PIL import Image
ims=[Image.open('shots/'+f+'.png').convert('RGB') for f in sys.argv[2:]]; ims=[m.resize((1000,round(m.height*1000/m.width))) for m in ims]; h=max(m.height for m in ims)
W=Image.new('RGB',(2000,h*((len(ims)+1)//2)))
for i,m in enumerate(ims): W.paste(m,(1000*(i%2),h*(i//2)))
W.save(sys.argv[1])
