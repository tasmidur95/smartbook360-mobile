import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { ApiError } from "@/core/http/api-error";
import { listQuery } from "@/core/http/query";
import { listAll, listPage } from "@/core/http/paging";
import type { Product } from "@/domain/types";
import type { StockLevelDto, VariantDto } from "./dto";
import { productFromLevel, productFromVariant } from "./mappers";
import type { ProductCatalog, ProductSource } from "./ports";

const PAGE_SIZE = 100;
/** How much of the catalogue is loaded up front. */
const LOADED_PAGES = 5;

/** Stock items with what is available (needs inventory.view). */
export class StockLevelSource implements ProductSource {
  constructor(private readonly http: HttpClient) {}
  async list() {
    return (await listAll<StockLevelDto>(this.http, Endpoints.stockLevels, { sortBy: "productName" }, LOADED_PAGES)).map(productFromLevel);
  }
  async search(term: string) {
    return (await listPage<StockLevelDto>(this.http, Endpoints.stockLevels, { search: term, pageSize: 30, sortBy: "productName" })).map(productFromLevel);
  }
  async page(term: string, page: number) {
    const result = await this.http.getPage<StockLevelDto>(Endpoints.stockLevels + listQuery({ search: term, page, pageSize: PAGE_SIZE, sortBy: "productName" }));
    return { items: result.items.map(productFromLevel), hasMore: page < (result.meta.totalPages || 1) };
  }
}

/** Sellable items with prices but no stock figures (the fallback for users without inventory.view). */
export class VariantSource implements ProductSource {
  constructor(private readonly http: HttpClient) {}
  async list() {
    return (await listAll<VariantDto>(this.http, Endpoints.variants, { filters: [["isActive", "eq", true]], sortBy: "productName" }, LOADED_PAGES)).map(productFromVariant);
  }
  async search(term: string) {
    return (await listPage<VariantDto>(this.http, Endpoints.variants, { search: term, pageSize: 30, filters: [["isActive", "eq", true]], sortBy: "productName" })).map(productFromVariant);
  }
  async page(term: string, page: number) {
    const result = await this.http.getPage<VariantDto>(Endpoints.variants + listQuery({ search: term, page, pageSize: PAGE_SIZE, filters: [["isActive", "eq", true]], sortBy: "productName" }));
    return { items: result.items.map(productFromVariant), hasMore: page < (result.meta.totalPages || 1) };
  }
}

export class CatalogRepository implements ProductCatalog {
  private source: ProductSource;
  private partial = false;

  constructor(
    private readonly stock: ProductSource,
    private readonly variants: ProductSource,
  ) {
    this.source = stock;
  }

  get isPartial() {
    return this.partial;
  }

  async load(canViewStock: boolean): Promise<Product[]> {
    const items = await this.loadFrom(canViewStock);
    this.partial = items.length >= PAGE_SIZE * LOADED_PAGES;
    return items;
  }

  more(term: string, page: number) {
    return this.source.page(term, term ? page : LOADED_PAGES + page);
  }

  private async loadFrom(canViewStock: boolean): Promise<Product[]> {
    this.source = canViewStock ? this.stock : this.variants;
    try {
      return await this.source.list();
    } catch (e) {
      // Only a refusal means "no stock figures for you". After a lost connection the stock source is still the right one.
      if (this.source === this.variants || !(e instanceof ApiError && e.status === 403)) throw e;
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
