import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Drops database objects that no current mobile, CMS, or API code references.
 * Hand-written on purpose: production runs with synchronize disabled.
 * Re-running is safe: every table/column operation checks information_schema.
 */
export class DropUnusedTablesAndColumns1793919000000
  implements MigrationInterface
{
  private async tableExists(
    queryRunner: QueryRunner,
    table: string,
  ): Promise<boolean> {
    const result = await queryRunner.query(
      `SELECT 1 FROM information_schema.tables
       WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1`,
      [table],
    );
    return Array.isArray(result) && result.length > 0;
  }

  private async columnExists(
    queryRunner: QueryRunner,
    table: string,
    column: string,
  ): Promise<boolean> {
    const result = await queryRunner.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?
       LIMIT 1`,
      [table, column],
    );
    return Array.isArray(result) && result.length > 0;
  }

  private async dropColumn(
    queryRunner: QueryRunner,
    table: string,
    column: string,
  ): Promise<void> {
    if (await this.columnExists(queryRunner, table, column)) {
      await queryRunner.query(
        `ALTER TABLE \`${table}\` DROP COLUMN \`${column}\``,
      );
    }
  }

  private async addColumn(
    queryRunner: QueryRunner,
    table: string,
    column: string,
    definition: string,
  ): Promise<void> {
    if (!(await this.columnExists(queryRunner, table, column))) {
      await queryRunner.query(
        `ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`,
      );
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (await this.tableExists(queryRunner, 'visitors')) {
      await queryRunner.query(`DROP TABLE \`visitors\``);
    }

    if (await this.tableExists(queryRunner, 'highlights')) {
      await queryRunner.query(`DROP TABLE \`highlights\``);
    }

    await this.dropColumn(queryRunner, 'members', 'quiz_winner');
    await this.dropColumn(queryRunner, 'members', 'profilePictureUrl_bak');
    await this.dropColumn(queryRunner, 'users', 'salt');
    await this.dropColumn(queryRunner, 'users', 'remember_token');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await this.addColumn(queryRunner, 'members', 'quiz_winner', 'INT NULL');
    await this.addColumn(
      queryRunner,
      'members',
      'profilePictureUrl_bak',
      'VARCHAR(255) NULL',
    );
    await this.addColumn(queryRunner, 'users', 'salt', 'VARCHAR(255) NULL');
    await this.addColumn(
      queryRunner,
      'users',
      'remember_token',
      'VARCHAR(255) NULL',
    );

    if (!(await this.tableExists(queryRunner, 'highlights'))) {
      await queryRunner.query(`
        CREATE TABLE \`highlights\` (
          id INT NOT NULL AUTO_INCREMENT,
          name VARCHAR(100) NULL,
          image VARCHAR(191) NULL,
          \`order\` INT NOT NULL DEFAULT 0,
          link VARCHAR(100) NULL,
          need_token TINYINT NOT NULL DEFAULT 0,
          created_at TIMESTAMP NULL,
          updated_at TIMESTAMP NULL,
          deleted_at TIMESTAMP NULL,
          PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin
      `);
    }

    if (!(await this.tableExists(queryRunner, 'visitors'))) {
      await queryRunner.query(`
        CREATE TABLE \`visitors\` (
          id INT NOT NULL AUTO_INCREMENT,
          date DATE NOT NULL,
          visitor INT NOT NULL DEFAULT 0,
          visitor_sync TINYINT(1) NOT NULL DEFAULT 1,
          created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
          updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
            ON UPDATE CURRENT_TIMESTAMP(6),
          PRIMARY KEY (id),
          INDEX IDX_visitors_date (date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin
      `);
    }
  }
}
