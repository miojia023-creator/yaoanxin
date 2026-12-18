// 药安心 · Atomhouse 表结构定义（10 张 DuckDB 表）。
// 单一事实来源是同目录下的 schema.json（供 apply-schema.mjs 直接读取建表）。
// 本文件提供 TypeScript 类型与工具，供 packages 内引用。

import schema from '../schema.json' with { type: 'json' };

export interface ColumnDef {
  name: string;
  type: string;
  nullable?: boolean;
  auto_increment?: boolean;
  unique?: boolean;
}

export interface TableDef {
  name: string;
  columns: ColumnDef[];
  primaryKey: string[];
}

export const TABLES: TableDef[] = schema.tables as TableDef[];

export const TABLE_NAMES = TABLES.map((t) => t.name) as string[];
