CREATE UNIQUE INDEX IF NOT EXISTS "sessions_menu_key" ON "zenubit_demo"."sessions" USING btree (("data"->>'menuKey')) WHERE "data"->>'menuKey' is not null;
