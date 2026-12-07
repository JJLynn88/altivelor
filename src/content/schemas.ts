import { z } from 'zod';
export const schemas = {
  pages: {
    home: z.object({
      editorial: z.object({
        hero: z.object({
          eyebrow: z.string(),
          firstLine: z.string(),
          secondLine: z.string(),
          intro: z.string(),
          primary: z.string(),
          secondary: z.string()
        }),
        collection: z.object({
          eyebrow: z.string(),
          firstLine: z.string(),
          secondLine: z.string(),
          all: z.string(),
          details: z.string(),
          ownership: z.string(),
          note: z.string()
        }),
        showroom: z.object({
          eyebrow: z.string(),
          title: z.string(),
          body: z.string(),
          tour: z.string(),
          plan: z.string(),
          passenger: z.string()
        }),
        mission: z.object({
          eyebrow: z.string(),
          title: z.string(),
          body: z.string(),
          action: z.string()
        }),
        ownership: z.object({
          eyebrow: z.string(),
          title: z.string(),
          body: z.string(),
          action: z.string()
        }),
        standard: z.object({
          eyebrow: z.string(),
          title: z.string(),
          body: z.string(),
          action: z.string()
        }),
        seller: z.object({
          eyebrow: z.string(),
          title: z.string(),
          body: z.string(),
          action: z.string()
        }),
        one: z.object({
          eyebrow: z.string(),
          title: z.string(),
          body: z.string(),
          action: z.string(),
          alliance: z.string()
        }),
        privateClient: z.object({
          eyebrow: z.string(),
          title: z.string(),
          advice: z.string(),
          access: z.string()
        })
      }),
      "hero": z.object({
        "headline": z.string(),
        "subheadline": z.string(),
        "cta1": z.string(),
        "cta2": z.string(),
        "cta3": z.string(),
        "statStrip": z.string(),
        "statDisclaimer": z.string()
      }),
      "featuredAircraft": z.object({
        "heading": z.string(),
        "disclaimer": z.string(),
        "viewAllLabel": z.string(),
        "aircraft": z.array(z.object({
          "id": z.string(),
          "make": z.string(),
          "model": z.string()
        }))
      }),
      "globalNetwork": z.object({
        "heading": z.string(),
        "subheading": z.string(),
        "disclaimer": z.string()
      }),
      "ownershipIntelligence": z.object({
        "heading": z.string(),
        "bodyText": z.string(),
        "subText": z.string(),
        "demoAircraft": z.string(),
        "demoDisclaimer": z.string(),
        "ctaLabel": z.string(),
        "rows": z.array(z.object({
          "id": z.string(),
          "label": z.string(),
          "value": z.string()
        }))
      }),
      "charterNetwork": z.object({
        "heading": z.string(),
        "bodyText": z.string(),
        "disclaimer": z.string(),
        "ctaLabel": z.string(),
        "stats": z.array(z.object({
          "id": z.string(),
          "label": z.string(),
          "value": z.string(),
          "subtext": z.string()
        }))
      }),
      "transactionProcess": z.object({
        "heading": z.string(),
        "steps": z.array(z.object({
          "id": z.string(),
          "number": z.string(),
          "title": z.string(),
          "description": z.string()
        }))
      }),
      "privateOffice": z.object({
        "heading": z.string(),
        "subheading": z.string(),
        "ctaLabel": z.string()
      })
    }),
    aircraft_exchange: z.object({
      "heading": z.string(),
      "subheading": z.string(),
      "eyebrow": z.string(),
      "searchPlaceholder": z.string(),
      "disclaimer": z.string(),
      "manufacturerPhotoDisclaimer": z.string(),
      "noResultsText": z.string()
    }),
    aircraft_detail: z.object({
      "breadcrumb": z.string(),
      "manufacturerPhotoDisclaimer": z.string(),
      "tabSpecs": z.string(),
      "tabEconomics": z.string(),
      "tabHistory": z.string(),
      "economicsDisclaimer": z.string(),
      "historyDisclaimer": z.string(),
      "requestOwnershipAnalysis": z.string(),
      "verifiedLabel": z.string(),
      "addToComparison": z.string()
    }),
    aircraft_compare: z.object({
      "heading": z.string(),
      "breadcrumb": z.string(),
      "subheading": z.string(),
      "noSelectionText": z.string(),
      "browseLabel": z.string(),
      "addAircraftLabel": z.string(),
      "viewListingLabel": z.string(),
      "disclaimer": z.string(),
      "specificationLabel": z.string()
    }),
    virtual_showroom: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "description": z.string(),
      "statsAircraft": z.string(),
      "statsCabinCategories": z.string(),
      "statsManufacturers": z.string(),
      "statsDimensionsVerified": z.string(),
      "heightToolLabel": z.string(),
      "heightToolDisclaimer": z.string(),
      "noResultsText": z.string(),
      "disclaimer": z.string(),
      "disclaimerLabel": z.string()
    }),
    showroom_detail: z.object({
      "breadcrumb": z.string(),
      "notFoundText": z.string(),
      "notFoundLink": z.string(),
      "heroImageDisclaimer": z.string(),
      "crossSectionLabel": z.string(),
      "heightToolLabel": z.string(),
      "heightToolDisclaimer": z.string(),
      "addToComparison": z.string(),
      "viewAvailableAircraft": z.string(),
      "featureLevelStandard": z.string(),
      "featureLevelAvailable": z.string(),
      "featureLevelNotAvailable": z.string(),
      "featureLegendStandard": z.string(),
      "featureLegendAvailable": z.string(),
      "featureLegendNotAvailable": z.string(),
      "performanceDisclaimer": z.string(),
      "performanceRangeNote": z.string(),
      "performanceSpeedNote": z.string(),
      "performanceAltitudeNote": z.string()
    }),
    showroom_compare: z.object({
      "breadcrumb": z.string(),
      "heading": z.string(),
      "heightLabel": z.string(),
      "noSelectionText": z.string(),
      "browseLabel": z.string(),
      "specificationLabel": z.string(),
      "featuresLabel": z.string(),
      "fullProfileLabel": z.string(),
      "addAircraftLabel": z.string(),
      "legendStandard": z.string(),
      "legendAvailable": z.string(),
      "legendNotAvailable": z.string(),
      "disclaimer": z.string()
    }),
    ownership_intelligence: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "description": z.string(),
      "advisoryDisclaimer": z.string(),
      "compOutright": z.string(),
      "compFinanced": z.string(),
      "compFractional": z.string(),
      "compCharter": z.string(),
      "downloadLabel": z.string(),
      "advisorLabel": z.string(),
      "disclaimer": z.string(),
      "disclaimerLabel": z.string()
    }),
    charter_network: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "advisoryNote": z.string(),
      "calculatorHeading": z.string(),
      "calendarHeading": z.string(),
      "calendarDescription": z.string(),
      "proposalHeading": z.string(),
      "proposalDescription": z.string(),
      "proposalDisclaimer": z.string(),
      "operatorsHeading": z.string(),
      "operatorsNote": z.string(),
      "revenueDisclaimer": z.string(),
      "downloadLabel": z.string(),
      "proposalCta": z.string(),
      "advisorCta": z.string()
    }),
    exchange: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "buyerHeading": z.string(),
      "buyerDescription": z.string(),
      "sellerHeading": z.string(),
      "sellerDescription": z.string(),
      "mandatesHeading": z.string(),
      "mandatesDescription": z.string(),
      "processHeading": z.string(),
      "processSteps": z.array(z.object({
        "step": z.number(),
        "title": z.string(),
        "description": z.string(),
        "id": z.string()
      })),
      "brokerNote": z.string(),
      "verificationDisclaimer": z.string(),
      "buyerCta": z.string(),
      "sellerCta": z.string(),
      "mandatesCta": z.string()
    }),
    exchange_buyer: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "verificationNote": z.string(),
      "brokerDisclosureNote": z.string(),
      "successHeading": z.string(),
      "successMessage": z.string(),
      "submitLabel": z.string()
    }),
    exchange_seller: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "verificationNote": z.string(),
      "msnNote": z.string(),
      "authorityNote": z.string(),
      "brokerDisclosureNote": z.string(),
      "successHeading": z.string(),
      "successMessage": z.string(),
      "submitLabel": z.string()
    }),
    exchange_mandates: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "confidentialityNote": z.string(),
      "respondNote": z.string(),
      "submitMandateHeading": z.string(),
      "submitMandateDescription": z.string(),
      "submitMandateNote": z.string(),
      "respondCta": z.string(),
      "submitMandateCta": z.string()
    }),
    escrow: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "demoNotice": z.string(),
      "regulatoryNotice": z.string(),
      "conflictDisclosure": z.string(),
      "disputeResolution": z.string(),
      "feeDisclosure": z.string(),
      "consultationHeading": z.string(),
      "consultationDescription": z.string(),
      "consultationNote": z.string(),
      "consultationCta": z.string(),
      "pillars": z.array(z.object({
        "title": z.string(),
        "description": z.string(),
        "id": z.string()
      })),
      "roles": z.array(z.object({
        "role": z.string(),
        "permissions": z.array(z.string()),
        "id": z.string()
      }))
    }),
    private_office: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "missionStatement": z.string(),
      "disclosureNotice": z.string(),
      "serviceCategories": z.array(z.object({
        "id": z.string(),
        "name": z.string(),
        "category": z.string(),
        "description": z.string(),
        "regulated": z.boolean(),
        "regulatoryNote": z.string(),
        "typicalProviders": z.string(),
        "priceIndicator": z.string(),
        "icon": z.string()
      })),
      "providerRegistrationHeading": z.string(),
      "providerRegistrationDescription": z.string(),
      "providerRegistrationNote": z.string(),
      "consultationHeading": z.string(),
      "consultationDescription": z.string(),
      "consultationNote": z.string()
    }),
    market_intelligence: z.object({
      "eyebrow": z.string(),
      "heading": z.string(),
      "subheading": z.string(),
      "dataIntegrityStatement": z.string(),
      "marketOverviewIntro": z.string(),
      "valueEstimatorIntro": z.string(),
      "passportIntro": z.string(),
      "passportDataClassification": z.array(z.object({
        "id": z.string(),
        "label": z.string(),
        "color": z.string(),
        "description": z.string()
      })),
      "subscriptionTiers": z.array(z.object({
        "id": z.string(),
        "name": z.string(),
        "tagline": z.string(),
        "targetAudience": z.string(),
        "features": z.array(z.string()),
        "notIncluded": z.array(z.string()),
        "pricingNote": z.string(),
        "bestFor": z.string()
      })),
      "coveredAircraftTypes": z.array(z.object({
        "manufacturer": z.string(),
        "models": z.array(z.string()),
        "id": z.string()
      })),
      "disclaimerFull": z.string()
    }),
    mission_studio: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "headingLine1": z.string(),
        "headingLine2": z.string(),
        "subheading": z.string()
      }),
      "cta": z.object({
        "heading": z.string(),
        "body": z.string(),
        "buttonLabel": z.string()
      }),
      "disclaimer": z.string(),
      "resultsRankedNote": z.string(),
      "noMatchHeading": z.string(),
      "noMatchBody": z.string(),
      "inquirySuccessHeading": z.string(),
      "inquirySuccessBody": z.string(),
      "inquiryDisclaimer": z.string()
    }),
    my_altivelor: z.object({
      "DASHBOARD_SECTIONS": z.array(z.object({
        "id": z.string(),
        "label": z.string(),
        "description": z.string(),
        "href": z.string()
      }))
    }),
    admin_media_management: z.object({
      "pageTitle": z.string(),
      "pageSubtitle": z.string(),
      "adminLabel": z.string(),
      "adminKeyLabel": z.string(),
      "adminKeyPlaceholder": z.string(),
      "mediaZonesSummary": z.string(),
      "aircraft": z.string(),
      "filterLabel": z.string(),
      "allTiers": z.string(),
      "tier1Label": z.string(),
      "tier2Label": z.string(),
      "tier3Label": z.string(),
      "allAircraft": z.string(),
      "zonesOf": z.string(),
      "zones": z.string(),
      "classificationDetails": z.string(),
      "replacePhotography": z.string(),
      "uploadInstructions": z.string(),
      "chooseFile": z.string(),
      "uploading": z.string(),
      "uploadSuccess": z.string(),
      "uploadWarning": z.string(),
      "acquisitionStatus": z.string(),
      "tier1Publishable": z.string(),
      "tier2Awaiting": z.string(),
      "tier3Generic": z.string(),
      "disclaimerNote": z.string(),
      "notConfirmed": z.string()
    })
  }
};
export type Schemas = typeof schemas;