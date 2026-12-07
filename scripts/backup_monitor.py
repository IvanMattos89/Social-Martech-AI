"""Backup consistente do SQLite do monitor (API de backup do sqlite3).

Uso: python scripts/backup_monitor.py [--db monitor.sqlite3] [--out-dir backups/]
Cria backups/monitor-YYYYMMDD-HHMMSS.sqlite3 e verifica abrindo o arquivo
e contando eventos e snapshots. Não copia o arquivo com o banco em uso:
a API de backup lê um snapshot consistente mesmo com o servidor rodando.
"""
import argparse
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path


def backup(db_path, out_dir):
    db_path = Path(db_path)
    if not db_path.exists():
        raise SystemExit(f'Banco não encontrado: {db_path}')
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')
    target = out_dir / f'monitor-{stamp}.sqlite3'
    source = sqlite3.connect(f'file:{db_path}?mode=ro', uri=True, timeout=15)
    dest = sqlite3.connect(target, timeout=15)
    try:
        source.backup(dest)
    finally:
        source.close()
        dest.close()
    check = sqlite3.connect(target, timeout=15)
    try:
        events = check.execute('select count(*) from events').fetchone()[0]
        snapshots = check.execute('select count(*) from snapshots').fetchone()[0]
    finally:
        check.close()
    print(f'Backup criado: {target} ({events} eventos, {snapshots} snapshots)')
    return target


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--db', type=Path, default=Path('monitor.sqlite3'))
    parser.add_argument('--out-dir', type=Path, default=Path('backups'))
    args = parser.parse_args()
    try:
        backup(args.db, args.out_dir)
    except (sqlite3.Error, OSError) as error:
        print(f'Falha no backup: {error}', file=sys.stderr)
        raise SystemExit(1)
