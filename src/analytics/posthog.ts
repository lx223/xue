// PostHog with everything switched off except the events we send ourselves. Downloaded only when sharing is on.
import posthog, { type CaptureResult } from "posthog-js/dist/module.slim.no-external";
import { clean } from "./events";

/**
 * What PostHog adds itself that we let through. Cookieless mode needs the user agent and host to count visitors, and
 * PostHog drops the user agent and IP address before storing the event.
 */
const FROM_POSTHOG = ["token", "distinct_id", "$cookieless_mode", "$process_person_profile", "$raw_user_agent", "$host", "$browser", "$os", "$device_type", "$lib", "$lib_version", "$insert_id", "$time"];

/** Our products share one PostHog project, and `app` tells their events apart. */
const APP = "pip";

/** The last stop before the network: only listed events, with only listed details. */
export function onlyListed(e: CaptureResult | null): CaptureResult | null {
  const details = e && clean(e.event, e.properties);
  if (!details) return null;
  const added = FROM_POSTHOG.flatMap((k) => (k in e.properties ? [[k, e.properties[k]]] : []));
  return { uuid: e.uuid, event: e.event, timestamp: e.timestamp, properties: { ...Object.fromEntries(added), ...details, app: APP } };
}

export function start(key: string, host: string) {
  posthog.init(key, {
    api_host: host,
    cookieless_mode: "always", // stores nothing on the device
    person_profiles: "never",
    before_send: onlyListed,
    autocapture: false,
    rageclick: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_dead_clicks: false,
    capture_exceptions: false,
    capture_heatmaps: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_conversations: true,
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    save_referrer: false,
    save_campaign_params: false,
    disableDeviceModel: true,
    opt_out_useragent_filter: import.meta.env.MODE === "e2e", // PostHog ignores automated browsers, which the tests are
  });
  return posthog;
}
