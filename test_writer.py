import hashlib
import os
import stat
import tempfile
import unittest
from pathlib import Path
from scripts.configure_writer import configure


class WriterSetup(unittest.TestCase):
    def test_secret_is_preserved_and_only_hash_is_written_to_sql(self):
        with tempfile.TemporaryDirectory() as directory:
            env = Path(directory)/'.env'
            sql = Path(directory)/'key.sql'
            env.write_text('EXISTING=preserved\n', encoding='utf-8')
            configure(env, sql)
            first = env.read_text(encoding='utf-8')
            secret = first.split('SM_WRITE_SECRET=')[1].strip()
            self.assertGreaterEqual(len(secret),32)
            sql_text = sql.read_text(encoding='utf-8')
            self.assertNotIn(secret,sql_text)
            # Hash com sal: sha256(sal + segredo), sal presente no SQL.
            import re
            salt = re.search(r"secret_salt\) values\(true,decode\('[0-9a-f]+','hex'\),'([0-9a-f]{32})'\)", sql_text).group(1)
            self.assertIn(hashlib.sha256((salt + secret).encode()).hexdigest(),sql_text)
            self.assertNotIn(hashlib.sha256(secret.encode()).hexdigest(),sql_text)
            configure(env,sql)
            self.assertEqual(first,env.read_text(encoding='utf-8'))
            self.assertIn('EXISTING=preserved',first)

    def test_env_file_is_owner_only(self):
        with tempfile.TemporaryDirectory() as directory:
            env = Path(directory)/'.env'
            sql = Path(directory)/'key.sql'
            env.write_text('EXISTING=preserved\n', encoding='utf-8')
            configure(env, sql)
            self.assertEqual(stat.S_IMODE(os.stat(env).st_mode), 0o600)
            self.assertIn('EXISTING=preserved', env.read_text(encoding='utf-8'))

    def test_duplicate_keys_and_same_output_are_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            env = Path(directory)/'.env'
            env.write_text('SM_WRITE_SECRET=\nSM_WRITE_SECRET =\n',encoding='utf-8')
            with self.assertRaises(ValueError):configure(env,Path(directory)/'key.sql')
            with self.assertRaises(ValueError):configure(env,env)
