// Loads teja's JSON. version 0 files are placeholders copied from "other".
import { DecisionSchema, Lexicon, type ProjectType } from "@/contracts";
import lexicon from "@data/lexicon/vague-terms.json";
import landingPage from "@data/schemas/landing_page.json";
import ecommerce from "@data/schemas/ecommerce.json";
import mobileApp from "@data/schemas/mobile_app.json";
import branding from "@data/schemas/branding.json";
import content from "@data/schemas/content.json";
import other from "@data/schemas/other.json";
import website from "@data/schemas/website.json";

const schemas: Record<ProjectType, unknown> = {
  website,
  landing_page: landingPage,
  ecommerce,
  mobile_app: mobileApp,
  branding,
  content,
  other,
};

export const getLexicon = () => Lexicon.parse(lexicon);
export const getSchema = (type: ProjectType) => DecisionSchema.parse(schemas[type]);
