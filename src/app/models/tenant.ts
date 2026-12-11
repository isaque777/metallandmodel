import { Address } from './address';
import { Type } from './type';

export class Tenant {
  id: number | string = '';
  title!: string;
  code!: string;
  path!: string;
  url!: string;
  type!: Type;
  email!: string;
  code3Digits!: string;
  date!: Date;
  memo?: string;
  memoEn?: string;
  memoFr?: string;
  /** When true, users who sign up on this tenant wait for an administrator's approval (default for new tenants). */
  requireUserApproval?: boolean;
  /** The tenant's single phone, in E.164 (e.g. `+15145551234`). */
  phoneNumber: string = '';
  /** ISO 3166-1 alpha-2 of the phone's country (e.g. `CA`), as `Country.code2Digits`. */
  phoneCountry?: string | null;
  /**
   * Google Analytics / Tag Manager id of the public sites: `G-`, `GT-`, `AW-`, `UA-` or `GTM-` followed by at least
   * 4 of `A-Z 0-9 -` (stored upper case, null when not set). Send `''` to clear it (null keeps the stored value).
   */
  analyticsId?: string | null;
  /** @deprecated no longer edited (one phone only); kept for old data. */
  phoneOperator: string = '';
  /** @deprecated no longer edited; kept for old data. */
  phoneWhatsapp: boolean = false;
  /** @deprecated one phone only; kept for old data. */
  phone2Number: string = '';
  /** @deprecated one phone only; kept for old data. */
  phone2Operator: string = '';
  /** @deprecated one phone only; kept for old data. */
  phone2Whatsapp: boolean = false;
  creci: string = '';
  facebook: string = '';
  instagram: string = '';
  youtube: string = '';
  twitter: string = '';
  linkedin: string = '';
  blogger: string = '';
  flickr: string = '';
  address: Address = new Address();
  tenantIntegration: any = null;

  tenantFile: any[] = [];
  // tenantFiles: any[] = [];
  tenantType: any[] = [];
  tenantLink: any[] = [];
  selectedTenantType: any[] = [];
  selectedTenantNeighborhood: any[] = [];

  primaryColor: string = '';
  secondaryColor: string = '';
  fontColor: string = '';
  thirdColor: string = '';
  primaryLightColor: string = '';
  primaryLineColor: string = '';
  backgroundImage: string = '';
}
