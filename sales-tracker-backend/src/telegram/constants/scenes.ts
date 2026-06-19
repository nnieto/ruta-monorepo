export enum SceneId {
  REGISTER_SELLER = 'REGISTER_SELLER',
  REGISTER_CUSTOMER = 'REGISTER_CUSTOMER',
  REGISTER_PROVIDER = 'REGISTER_PROVIDER',
  NEW_SALE = 'NEW_SALE',
  NEW_PURCHASE_ORDER = 'NEW_PURCHASE_ORDER',
}

export enum BotAction {
  REGISTER_SELLER = 'register_seller',
  REGISTER_CUSTOMER = 'register_customer',
  REGISTER_PROVIDER = 'register_provider',
  NEW_SALE = 'new_sale',
  NEW_PURCHASE_ORDER = 'new_purchase_order',
  PENDING_PROVIDER_PAYMENTS = 'pending_provider_payments',
  PENDING_SALES = 'pending_sales',
  EXPORT_PENDING_PDF = 'export_pending_pdf',
  EXPORT_PENDING_EXCEL = 'export_pending_excel',
}
