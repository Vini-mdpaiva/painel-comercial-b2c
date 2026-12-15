"""Gera index.html a partir de page.html (a mesma página do dashboard no Claude).
Uso: python3 tools/build.py"""
from pathlib import Path
root = Path(__file__).resolve().parent.parent
page = (root / 'page.html').read_text(encoding='utf-8')
page = page.replace('<meta name="dash-one-writer">\n', '').replace('<meta name="dash-form" content="dashboard">\n', '')
shell = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Performance comercial · Prevident e Simplus</title>
<link rel="stylesheet" href="assets/tokens.css">
<script src="https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js"></script>
<script src="assets/dash.js"></script>
</head>
<body>
<div id="dash-root">
{page}
</div>
</body>
</html>
'''
(root / 'index.html').write_text(shell, encoding='utf-8')
print('index.html gerado')
