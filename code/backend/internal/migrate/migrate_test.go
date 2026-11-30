package migrate_test

import (
	"context"
	"database/sql"
	"os"
	"testing"
	"testing/fstest"

	_ "github.com/jackc/pgx/v5/stdlib"

	"github.com/ThanhNV121097/project-52befdf5/backend/internal/migrate"
)

func TestPendingOrdersUpFilesOnly(t *testing.T) {
	files := fstest.MapFS{
		"20260102000000_b.up.sql":   {Data: []byte("SELECT 1;")},
		"20260101000000_a.up.sql":   {Data: []byte("SELECT 1;")},
		"20260101000000_a.down.sql": {Data: []byte("SELECT 1;")},
	}
	got, err := migrate.Pending(files)
	if err != nil {
		t.Fatal(err)
	}
	want := []string{"20260101000000_a.up.sql", "20260102000000_b.up.sql"}
	if len(got) != len(want) || got[0] != want[0] || got[1] != want[1] {
		t.Fatalf("Pending = %v, want %v", got, want)
	}
}

func TestNeedsNoTransaction(t *testing.T) {
	cases := map[string]bool{
		"CREATE INDEX CONCURRENTLY idx ON t (a);":        true,
		"create unique index concurrently idx on t (a);": true,
		"CREATE INDEX idx ON t (a);":                     false,
		"CREATE TABLE concurrently_t (id int);":          false,
	}
	for body, want := range cases {
		if got := migrate.NeedsNoTransaction(body); got != want {
			t.Errorf("NeedsNoTransaction(%q) = %v, want %v", body, got, want)
		}
	}
}

func TestUpIsIdempotent(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	db, err := sql.Open("pgx", url)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	ctx := context.Background()
	files := fstest.MapFS{
		"20260101000000_probe.up.sql": {Data: []byte("CREATE TABLE IF NOT EXISTS migrate_probe (id int);")},
	}
	t.Cleanup(func() {
		_, _ = db.Exec(`DROP TABLE IF EXISTS migrate_probe`)
		_, _ = db.Exec(`DELETE FROM schema_migrations WHERE version = '20260101000000_probe'`)
	})
	for i := 0; i < 2; i++ {
		if err := migrate.Up(ctx, db, files); err != nil {
			t.Fatalf("run %d: %v", i+1, err)
		}
	}
	var n int
	if err := db.QueryRow(`SELECT count(*) FROM schema_migrations WHERE version = '20260101000000_probe'`).Scan(&n); err != nil {
		t.Fatal(err)
	}
	if n != 1 {
		t.Fatalf("version recorded %d times, want 1", n)
	}
}
