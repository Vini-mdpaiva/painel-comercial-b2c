"""Criptografa a lista de contas pendentes (dados de clientes) para a área do administrador.

Uso: python3 tools/encrypt_admin.py prev_pend_contas.csv secure/lista_admin.enc.json

A lista é trancada com AES-256-GCM e a chave AES é trancada com a chave pública RSA
(tools/admin_pubkey.pem). Só o site, com a chave privada guardada no Vercel
(ADMIN_DATA_KEY), consegue abrir. O CSV original nunca deve ir para o repositório.
"""
import base64, json, os, sys, datetime
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

src, dst = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
pub = serialization.load_pem_public_key(open(os.path.join(here, 'admin_pubkey.pem'), 'rb').read())
data = open(src, 'rb').read()
key, iv = AESGCM.generate_key(bit_length=256), os.urandom(12)
ct_tag = AESGCM(key).encrypt(iv, data, None)
ek = pub.encrypt(key, padding.OAEP(mgf=padding.MGF1(algorithm=hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
b = lambda x: base64.b64encode(x).decode()
os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
json.dump({'v': 1, 'gerado_em': datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).isoformat(timespec='minutes'),
           'ek': b(ek), 'iv': b(iv), 'ct': b(ct_tag[:-16]), 'tag': b(ct_tag[-16:])}, open(dst, 'w'))
print('ok', dst, len(data), 'bytes')
