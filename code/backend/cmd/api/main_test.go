package main

import "testing"

func TestListenPort(t *testing.T) {
	env := func(m map[string]string) func(string) string {
		return func(k string) string { return m[k] }
	}
	cases := []struct {
		name string
		env  map[string]string
		want string
	}{
		{"port wins", map[string]string{"PORT": "9000", "APP_PORT": "9100"}, "9000"},
		{"app port next", map[string]string{"APP_PORT": "9100"}, "9100"},
		{"default", map[string]string{}, "8080"},
	}
	for _, c := range cases {
		if got := listenPort(env(c.env)); got != c.want {
			t.Errorf("%s: listenPort = %q, want %q", c.name, got, c.want)
		}
	}
}
