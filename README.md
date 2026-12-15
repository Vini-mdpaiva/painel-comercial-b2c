# Painel comercial B2C · Prevident e Simplus

Painel executivo de performance (vidas, vendas, MRR, praças, funil e eficiência do time) para a diretoria.

- `page.html`: a página do dashboard (a mesma usada no Claude).
- `index.html`: gerado por `python3 tools/build.py` a partir de `page.html`.
- `assets/dash.js`: lê os arquivos de `data/` e desenha a página fora do Claude.
- `data/`: dados agregados (sem dados pessoais), atualizados todo dia útil pela rotina do Claude:
  - Exacttus (Prevident): `prev_*.csv`
  - SimplusSys (Simplus): `simp_*.csv`
  - Atto (discador): `atto_agentes.csv`
  - HubSpot (retrato diário): `hs_*.json`, gerados por `tools/hubspot_tsv_to_json.py`
- `middleware.js`: o painel é aberto; bloqueia arquivos internos. Só a área do administrador (`/admin`) pede login.

Repositório privado. Não publique este conteúdo em repositório público.
