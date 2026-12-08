import sys
from PIL import Image
plate = Image.frombytes('RGBA',(1040,590), open(sys.argv[1],'rb').read())
base = Image.new('RGBA',plate.size,'#1c3236')
base.alpha_composite(plate)
base.convert('RGB').save(sys.argv[2])
