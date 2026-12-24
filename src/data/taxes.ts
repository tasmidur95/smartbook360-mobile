import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { listAll } from "@/core/http/paging";
import type { TaxSetup } from "@/domain/tax";
import type { OrganizationDto, TaxProfileDto, TaxRateDto } from "./dto";
import type { TaxSettings } from "./ports";

/** The shop's VAT setup, so totals on screen include the tax the API will add. */
export class ApiTaxSettings implements TaxSettings {
  constructor(private readonly http: HttpClient) {}

  async load(): Promise<TaxSetup> {
    const [profiles, rates, shop] = await Promise.all([
      listAll<TaxProfileDto>(this.http, Endpoints.taxProfiles),
      listAll<TaxRateDto>(this.http, Endpoints.taxRates),
      this.http.get<OrganizationDto>(Endpoints.organization),
    ]);
    return { profiles, rates, vatRegistered: shop.vatRegistered, pricesIncludeTax: shop.pricesIncludeTax, precision: shop.moneyPrecision ?? 2 };
  }
}
