from PIL import Image
a=[Image.open(f'r4-{n}.png').crop((90,115,1410,945)) for n in ['New-rail','New-cards','New-lamp','New-bid']]
o=Image.new('RGB',(2650,1670),'white')
for i,x in enumerate(a): o.paste(x,((i%2)*1330,(i//2)*840))
o.save('r4-a.png')
