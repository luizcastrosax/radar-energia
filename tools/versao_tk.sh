#!/bin/sh
# BlackBelt The mayors · rode antes de publicar: muda o número de versão dos arquivos para o celular não usar a cópia antiga.
V=${1:-$(date +%Y%m%d%H%M)}; cd "$(dirname "$0")/../taekwondo" || exit 1
sed -i -E "s#(from '\./[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$V'#g" js/*.js
sed -i -E "s#((estilo\.css|config\.js|js/app\.js|app\.webmanifest))(\?v=[0-9]+)?\"#\1?v=$V\"#g" index.html
