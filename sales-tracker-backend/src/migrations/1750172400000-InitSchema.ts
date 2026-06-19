import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1750172400000 implements MigrationInterface {
  name = 'InitSchema1750172400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enum types
    await queryRunner.query(
      `CREATE TYPE "public"."sales_status_enum" AS ENUM('PAID', 'PENDING')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."purchase_orders_status_enum" AS ENUM('PAID', 'PENDING')`,
    );

    // sellers
    await queryRunner.query(`
      CREATE TABLE "sellers" (
        "id"              uuid              NOT NULL DEFAULT uuid_generate_v4(),
        "name"            character varying(255) NOT NULL,
        "address"         character varying(255) NOT NULL,
        "phone"           character varying(50)  NOT NULL,
        "additionalPhone" character varying(50)  DEFAULT NULL,
        "createdAt"       TIMESTAMPTZ       NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sellers_id" PRIMARY KEY ("id")
      )
    `);

    // customers
    await queryRunner.query(`
      CREATE TABLE "customers" (
        "id"              uuid              NOT NULL DEFAULT uuid_generate_v4(),
        "name"            character varying(255) NOT NULL,
        "address"         character varying(255) NOT NULL,
        "phone"           character varying(50)  NOT NULL,
        "additionalPhone" character varying(50)  DEFAULT NULL,
        "createdAt"       TIMESTAMPTZ       NOT NULL DEFAULT now(),
        CONSTRAINT "PK_customers_id" PRIMARY KEY ("id")
      )
    `);

    // providers
    await queryRunner.query(`
      CREATE TABLE "providers" (
        "id"              uuid              NOT NULL DEFAULT uuid_generate_v4(),
        "name"            character varying(255) NOT NULL,
        "address"         character varying(255) NOT NULL,
        "phone"           character varying(50)  NOT NULL,
        "additionalPhone" character varying(50)  DEFAULT NULL,
        "createdAt"       TIMESTAMPTZ       NOT NULL DEFAULT now(),
        CONSTRAINT "PK_providers_id" PRIMARY KEY ("id")
      )
    `);

    // sales
    await queryRunner.query(`
      CREATE TABLE "sales" (
        "id"          uuid              NOT NULL DEFAULT uuid_generate_v4(),
        "amount"      numeric(12, 2)    NOT NULL,
        "productSold" character varying(255) NOT NULL,
        "status"      "public"."sales_status_enum" NOT NULL DEFAULT 'PENDING',
        "customerId"  uuid              NOT NULL,
        "sellerId"    uuid              NOT NULL,
        "createdAt"   TIMESTAMPTZ       NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sales_id" PRIMARY KEY ("id")
      )
    `);

    // purchase_orders
    await queryRunner.query(`
      CREATE TABLE "purchase_orders" (
        "id"             uuid              NOT NULL DEFAULT uuid_generate_v4(),
        "amount"         numeric(12, 2)    NOT NULL,
        "productBought"  character varying(255) NOT NULL,
        "status"         "public"."purchase_orders_status_enum" NOT NULL DEFAULT 'PENDING',
        "providerId"     uuid              NOT NULL,
        "createdAt"      TIMESTAMPTZ       NOT NULL DEFAULT now(),
        CONSTRAINT "PK_purchase_orders_id" PRIMARY KEY ("id")
      )
    `);

    // Foreign keys — sales
    await queryRunner.query(`
      ALTER TABLE "sales"
        ADD CONSTRAINT "FK_sales_customerId"
        FOREIGN KEY ("customerId") REFERENCES "customers"("id")
        ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "sales"
        ADD CONSTRAINT "FK_sales_sellerId"
        FOREIGN KEY ("sellerId") REFERENCES "sellers"("id")
        ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    // Foreign keys — purchase_orders
    await queryRunner.query(`
      ALTER TABLE "purchase_orders"
        ADD CONSTRAINT "FK_purchase_orders_providerId"
        FOREIGN KEY ("providerId") REFERENCES "providers"("id")
        ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "purchase_orders" DROP CONSTRAINT "FK_purchase_orders_providerId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sales" DROP CONSTRAINT "FK_sales_sellerId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sales" DROP CONSTRAINT "FK_sales_customerId"`,
    );

    await queryRunner.query(`DROP TABLE "purchase_orders"`);
    await queryRunner.query(`DROP TABLE "sales"`);
    await queryRunner.query(`DROP TABLE "providers"`);
    await queryRunner.query(`DROP TABLE "customers"`);
    await queryRunner.query(`DROP TABLE "sellers"`);

    await queryRunner.query(
      `DROP TYPE "public"."purchase_orders_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."sales_status_enum"`);
  }
}
