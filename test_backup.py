import sqlite3
import tempfile
import unittest
from pathlib import Path
from scripts.backup_monitor import backup


class BackupTests(unittest.TestCase):
    def test_backup_copies_events_and_snapshots(self):
        with tempfile.TemporaryDirectory() as directory:
            db = Path(directory) / 'monitor.sqlite3'
            source = sqlite3.connect(db)
            source.execute('create table events(id text primary key, created real, status text, payload_hash text)')
            source.execute('create table snapshots(id integer primary key, platform text, result text)')
            source.execute("insert into events values('a',1,'done','h')")
            source.execute("insert into snapshots(platform,result) values('Instagram','{}')")
            source.commit(); source.close()
            target = backup(db, Path(directory) / 'backups')
            check = sqlite3.connect(target)
            self.assertEqual(check.execute('select count(*) from events').fetchone()[0], 1)
            self.assertEqual(check.execute('select count(*) from snapshots').fetchone()[0], 1)
            check.close()

    def test_missing_db_fails(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(SystemExit):
                backup(Path(directory) / 'ausente.sqlite3', Path(directory) / 'backups')
