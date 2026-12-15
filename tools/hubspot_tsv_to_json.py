"""Converte a tabela TSV que o HubSpot (query_crm_data) devolve em JSON {columns, rows},
no mesmo formato que o loader da página usa. Uso: python3 hubspot_tsv_to_json.py entrada.tsv saida.json
A entrada é o trecho depois de "Dataset TSV:" (cabeçalho + linhas)."""
import json, re, sys

def parse(txt):
    if 'Dataset TSV:' in txt:
        txt = txt.split('Dataset TSV:', 1)[1]
    lines = [l for l in txt.strip('\n').split('\n') if '\t' in l]
    head = [(re.search(r'\[([^\]]+)\]', h).group(1) if re.search(r'\[([^\]]+)\]', h) else h.strip()) for h in lines[0].split('\t')]
    columns, rows = [], []
    for l in lines[1:]:
        o = {}
        for i, c in enumerate(l.split('\t')):
            k = head[i]
            m = re.match(r'^(.*) \((\d+)\)$', c)
            if m:
                o[k] = m.group(1); o[k + '_id'] = m.group(2)
            elif re.match(r'^-?\d+(\.\d+)?$', c):
                o[k] = float(c) if '.' in c else int(c)
            else:
                o[k] = 'Não informado' if c == 'Unassigned' else c
        for k in o:
            if k not in columns: columns.append(k)
        rows.append(o)
    return {'columns': columns, 'rows': rows}

if __name__ == '__main__':
    json.dump(parse(open(sys.argv[1], encoding='utf-8').read()), open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
