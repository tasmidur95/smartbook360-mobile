import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { listAll, listPage } from "@/core/http/paging";
import type { Product } from "@/domain/types";
import type { StockLevelDto, VariantDto } from "./dto";
import { productFromLevel, productFromVariant } from "./mappers";
import type { ProductCatalog, ProductSource } from "./ports";

/** Stock items with what is available (needs inventory.view). */
export class StockLevelSource implements ProductSource {
  constructor(private readonly http: HttpClient) {}
  async list() {
    return (await listAll<StockLevelDto>(this.http, Endpoints.stockLevels, { sortBy: "productName" })).map(productFromLevel);
  }
  async search(term: string) {
    return (await listPage<StockLevelDto>(this.http, Endpoints.stockLevels, { search: term, pageSize: 30, sortBy: "productName" })).map(productFromLevel);
  }
}

/** Sellable items with prices but no stock figures (the fallback for users without inventory.view). */
export class VariantSource implements ProductSource {
  constructor(private readonly http: HttpClient) {}
  async list() {
    return (await listAll<VariantDto>(this.http, Endpoints.variants, { filters: [["isActive", "eq", true]], sortBy: "productName" })).map(productFromVariant);
  }
  async search(term: string) {
    return (await listPage<VariantDto>(this.http, Endpoints.variants, { search: term, pageSize: 30, filters: [["isActive", "eq", true]], sortBy: "productName" })).map(productFromVariant);
  }
}

export class CatalogRepository implements ProductCatalog {
  private source: ProductSource;

  constructor(
    private readonly stock: ProductSource,
    private readonly variants: ProductSource,
  ) {
    this.source = stock;
  }

  async load(canViewStock: boolean): Promise<Product[]> {
    this.source = canViewStock ? this.stock : this.variants;
    try {
      return await this.source.list();
    } catch (e) {
      if (this.source === this.variants) throw e;
      this.source = this.variants;
      return this.source.list();
    }
  }

  search(term: string) {
    return this.source.search(term);
  }

  searchItems(term: string) {
    return this.variants.search(term);
  }
}
