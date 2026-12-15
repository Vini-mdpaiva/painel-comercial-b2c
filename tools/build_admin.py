"""Gera admin/admin.js juntando o gerador de .xlsx e a lógica da área do administrador."""
import os
here = os.path.dirname(os.path.abspath(__file__))
core = open(os.path.join(here, 'xlsx_core.js')).read()
app = open(os.path.join(here, 'admin_app.js')).read()
open(os.path.join(here, '..', 'admin', 'admin.js'), 'w').write('// Gerado por tools/build_admin.py. Não edite à mão.\n(() => {\n' + core + '\n' + app + '\n})();\n')
print('admin/admin.js gerado')
