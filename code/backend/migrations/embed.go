// Package migrations carries the SQL files into the binary. The embed pattern
// is resolved relative to this file, so it has to live beside the files.
package migrations

import "embed"

// Files holds every *.sql file in this directory, named
// {yyyymmddhhmmss}_{name}.up.sql and .down.sql.
//
//go:embed *.sql
var Files embed.FS
