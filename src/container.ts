import { AuthService } from "@/core/auth/auth-service";
import { InMemoryAccessTokenStore } from "@/core/auth/access-token-store";
import { FetchHttpClient } from "@/core/http/fetch-http-client";
import type { HttpClient } from "@/core/http/http-client";
import { CatalogRepository, StockLevelSource, VariantSource } from "@/data/catalog";
import { DocumentLookup, PurchaseRepository, SaleRepository } from "@/data/documents";
import { ApiExpenseRepository } from "@/data/expenses";
import { ApiDueSchedule } from "@/data/due-schedule";
import { ApiStockAdjuster } from "@/data/inventory";
import { ApiOrderRepository } from "@/data/orders";
import { PartyGateway } from "@/data/parties";
import { PartySettlement, PaymentMethodRepository } from "@/data/payments";
import { ApiTaxSettings } from "@/data/taxes";
import type { DocumentReader, DueSchedule, ExpenseRepository, OrderRepository, PartyDirectory, PaymentMethods, ProductCatalog, ReportRepository, ReturnGateway, SettlementGateway, TaxSettings } from "@/data/ports";
import { ApiReportRepository } from "@/data/reports";
import { purchaseReturns, saleReturns } from "@/data/returns";
import { OrderSaver, PurchaseSaver, ReturnSaver, type DocumentSavers } from "./services/document-savers";
import { SaleService } from "./services/sale-service";
import { StockService } from "./services/stock-service";

/** Everything the UI depends on, as interfaces. */
export interface Services {
  auth: AuthService;
  http: HttpClient;
  catalog: ProductCatalog;
  customers: PartyDirectory;
  suppliers: PartyDirectory;
  methods: PaymentMethods;
  taxes: TaxSettings;
  collections: SettlementGateway;
  supplierPayments: SettlementGateway;
  sales: SaleService;
  documents: DocumentSavers;
  returnSources: { sreturn: ReturnGateway; preturn: ReturnGateway };
  lookup: DocumentReader;
  expenses: ExpenseRepository;
  stock: StockService;
  orders: OrderRepository;
  reports: ReportRepository;
  dueSchedule: DueSchedule;
}

export interface ContainerOptions {
  onSessionLost: () => void;
  networkMessage: () => string;
}

/** The composition root: the only place that knows which concrete classes implement the interfaces. */
export function createServices(options: ContainerOptions): Services {
  const tokens = new InMemoryAccessTokenStore();
  // The http client needs to renew sessions and the auth service needs the http client: break the cycle with a late-bound function.
  let auth!: AuthService;
  const http = new FetchHttpClient({ tokens, refresh: () => auth.renew(), onSessionLost: options.onSessionLost, networkMessage: options.networkMessage });
  auth = new AuthService(http, tokens);

  const orders = new ApiOrderRepository(http);
  const returns = { sreturn: saleReturns(http), preturn: purchaseReturns(http) };
  return {
    auth,
    http,
    catalog: new CatalogRepository(new StockLevelSource(http), new VariantSource(http)),
    customers: new PartyGateway(http, "customer"),
    suppliers: new PartyGateway(http, "supplier"),
    methods: new PaymentMethodRepository(http),
    taxes: new ApiTaxSettings(http),
    collections: new PartySettlement(http, "customer"),
    supplierPayments: new PartySettlement(http, "supplier"),
    sales: new SaleService(new SaleRepository(http)),
    documents: {
      purchase: new PurchaseSaver(new PurchaseRepository(http)),
      po: new OrderSaver(orders),
      sreturn: new ReturnSaver(returns.sreturn, false),
      preturn: new ReturnSaver(returns.preturn, true),
    },
    returnSources: returns,
    lookup: new DocumentLookup(http),
    expenses: new ApiExpenseRepository(http),
    stock: new StockService(new ApiStockAdjuster(http)),
    orders,
    reports: new ApiReportRepository(http),
    dueSchedule: new ApiDueSchedule(http),
  };
}
