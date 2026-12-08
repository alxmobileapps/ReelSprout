import pathlib,base64,re
s=pathlib.Path('src/index.html').read_text()
m=pathlib.Path('muxer.min.js').read_text()
FAM={'poppins':'Poppins','bebas-neue':'Bebas Neue','fredoka':'Fredoka','bangers':'Bangers','montserrat':'Montserrat','anton':'Anton','luckiest-guy':'Luckiest Guy','press-start-2p':'Press Start 2P','permanent-marker':'Permanent Marker','pacifico':'Pacifico','black-ops-one':'Black Ops One','righteous':'Righteous'}
css=[]
for f in sorted(pathlib.Path('fonts').glob('*.woff2')):
  k,w=re.match(r'(.+)-latin-(\d+)-normal',f.stem).groups()
  b=base64.b64encode(f.read_bytes()).decode()
  css.append(f'@font-face{{font-family:"{FAM[k]}";font-weight:{w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,{b}) format("woff2")}}')
assert '/*MP4MUXER*/' in s and '/*FONTS*/' in s
pathlib.Path('www').mkdir(exist_ok=True)
pathlib.Path('www/index.html').write_text(s.replace('/*MP4MUXER*/',m).replace('/*FONTS*/','\n'.join(css)))
print('built',len(s)+len(m)+sum(map(len,css)))
