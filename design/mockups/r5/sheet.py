import sys
from PIL import Image
fs=sys.argv[2:]; ims=[Image.open('shots/'+f+'.png').convert('RGB').resize((1000,673)) for f in fs]
W=Image.new('RGB',(2000,673*((len(ims)+1)//2)))
for i,m in enumerate(ims): W.paste(m,(1000*(i%2),673*(i//2)))
W.save(sys.argv[1])
