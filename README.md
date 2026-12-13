# proyectos_zenubit

Aplicación desplegada en **Vercel** con base de datos **Neon** (Postgres serverless).

## Stack
- Frontend/Backend: _por definir_ (Next.js recomendado)
- Base de datos: Neon (Postgres)
- Deploy: Vercel

## Desarrollo local

```bash
npm install
npm run dev
```

## Variables de entorno

Copiar `.env.example` a `.env.local` y completar:

```
DATABASE_URL=postgresql://...  # connection string de Neon (pooled)
```
