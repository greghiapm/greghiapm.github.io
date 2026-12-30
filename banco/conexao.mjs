import pg from "pg";

export async function conectar() {
  const endereco = process.env.DATABASE_URL;
  if (!endereco) {
    console.error('Falta DATABASE_URL. Ex.: DATABASE_URL="postgres://usuario:senha@servidor/banco?sslmode=require"');
    process.exit(1);
  }
  const bd = new pg.Client({ connectionString: endereco });
  await bd.connect();
  return bd;
}
