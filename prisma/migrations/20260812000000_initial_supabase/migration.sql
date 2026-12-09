-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'student',
    "carrera" TEXT NOT NULL DEFAULT '',
    "universidad" TEXT NOT NULL DEFAULT '',
    "bio" TEXT NOT NULL DEFAULT '',
    "reset_password_code_hash" TEXT,
    "reset_password_expires_at" TIMESTAMP(3),
    "reset_password_verified" BOOLEAN NOT NULL DEFAULT false,
    "fecha_registro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "docentes" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "foto" TEXT NOT NULL DEFAULT '',
    "carrera" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "universidades" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cursos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "biografia" TEXT NOT NULL DEFAULT '',
    "puntual" INTEGER NOT NULL DEFAULT 0,
    "estricto" INTEGER NOT NULL DEFAULT 0,
    "motivador" INTEGER NOT NULL DEFAULT 0,
    "rating_promedio" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_reviews" INTEGER NOT NULL DEFAULT 0,
    "positivos_total" INTEGER NOT NULL DEFAULT 0,
    "negativos_total" INTEGER NOT NULL DEFAULT 0,
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "docentes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "docente_id" UUID NOT NULL,
    "comentario" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "curso" TEXT NOT NULL DEFAULT '',
    "recomendado" BOOLEAN NOT NULL DEFAULT false,
    "positivo" INTEGER NOT NULL DEFAULT 0,
    "negativo" INTEGER NOT NULL DEFAULT 0,
    "puntual" BOOLEAN NOT NULL DEFAULT false,
    "estricto" BOOLEAN NOT NULL DEFAULT false,
    "motivador" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorites" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "docente_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "docentes_carrera_idx" ON "docentes"("carrera");

-- CreateIndex
CREATE INDEX "docentes_nivel_idx" ON "docentes"("nivel");

-- CreateIndex
CREATE INDEX "docentes_rating_promedio_idx" ON "docentes"("rating_promedio");

-- CreateIndex
CREATE INDEX "reviews_docente_id_created_at_idx" ON "reviews"("docente_id", "created_at");

-- CreateIndex
CREATE INDEX "reviews_user_id_created_at_idx" ON "reviews"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "reviews_user_id_docente_id_key" ON "reviews"("user_id", "docente_id");

-- CreateIndex
CREATE INDEX "favorites_user_id_created_at_idx" ON "favorites"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "favorites_user_id_docente_id_key" ON "favorites"("user_id", "docente_id");

-- AddForeignKey
ALTER TABLE "docentes" ADD CONSTRAINT "docentes_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docentes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "docentes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
