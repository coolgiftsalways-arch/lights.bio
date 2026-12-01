// Store settings from the server (UPI discount %, COD on/off, offer campaign), loaded once.
// Set them in server/.env — see server/config/pricing.js.
import { useEffect, useState } from "react";
import { API } from "./cart";

export const DEFAULT_CONFIG = {
  payment: {
    upi: { enabled: true, discountPercent: 10, delivery: { minDays: 3, maxDays: 5 } },
    cod: { enabled: true, discountPercent: 0, advance: 0, delivery: { minDays: 7, maxDays: 10 } },
  },
  campaign: null,
};

let request = null;
let cached = null;

export function loadStoreConfig() {
  if (!request) {
    request = fetch(`${API}/store/config`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("config"))))
      .then((data) => (cached = data))
      .catch(() => {
        request = null; // try again next time
        return DEFAULT_CONFIG;
      });
  }
  return request;
}

// React hook: the store config (defaults until the server answers).
// `loaded` is false until the server has answered (or failed).
export function useStoreConfig() {
  const [config, setConfig] = useState(() => (cached ? { ...cached, loaded: true } : { ...DEFAULT_CONFIG, loaded: false }));
  useEffect(() => {
    let alive = true;
    loadStoreConfig().then((c) => alive && setConfig({ ...(c || DEFAULT_CONFIG), loaded: true }));
    return () => {
      alive = false;
    };
  }, []);
  return config;
}

export const upiPercentOf = (config) => config?.payment?.upi?.discountPercent ?? 10;
export const codPercentOf = (config) => config?.payment?.cod?.discountPercent ?? 0;
// % off for a payment method ("upi" | "cod")
export const percentFor = (config, method) => (method === "cod" ? codPercentOf(config) : upiPercentOf(config));
// paise a COD order pays online to confirm (0 = none)
export const codAdvanceOf = (config) => config?.payment?.cod?.advance ?? 0;
