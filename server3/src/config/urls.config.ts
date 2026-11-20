import { rawEnv } from './env';

export const urlsConfig = {
  frontend: {
    seller: rawEnv.SELLER_FRONTEND_URL,
    buyer: rawEnv.BUYER_FRONTEND_URL,
    delivery: rawEnv.DELIVERY_FRONTEND_URL,
    admin: rawEnv.ADMIN_FRONTEND_URL,
  },
  backend: {
    seller: rawEnv.SELLER_BACKEND_URL,
    buyer: rawEnv.BUYER_BACKEND_URL,
    delivery: rawEnv.DELIVERY_BACKEND_URL,
    admin: rawEnv.ADMIN_BACKEND_URL,
  },
  production: {
    vercel: {
      frontend: rawEnv.DELIVERY_VERCEL_FRONTEND_URL,
      backend: rawEnv.DELIVERY_VERCEL_BACKEND_URL,
    },
    domains: {
      deliveryAgent: {
        com: rawEnv.DELIVERY_AGENT_DOMAIN_COM,
        in: rawEnv.DELIVERY_AGENT_DOMAIN_IN,
      },
      serviceExecuter: {
        com: rawEnv.SERVICE_EXECUTER_DOMAIN_COM,
        in: rawEnv.SERVICE_EXECUTER_DOMAIN_IN,
      },
    },
  },
  social: {
    instagram: rawEnv.SOCIAL_INSTAGRAM_URL,
    facebook: rawEnv.SOCIAL_FACEBOOK_URL,
    linkedin: rawEnv.SOCIAL_LINKEDIN_URL,
    twitter: rawEnv.SOCIAL_TWITTER_URL,
    youtube: rawEnv.SOCIAL_YOUTUBE_URL,
  },
};

export type UrlsConfig = typeof urlsConfig;
