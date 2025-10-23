import { Region, SimpleAuthenticationDetailsProvider } from "oci-common";
import { QueueClient } from "oci-queue";
import { appConfig } from "../config/env";

const region = Region.fromRegionId(appConfig.region);

const authProvider = new SimpleAuthenticationDetailsProvider(
  appConfig.tenancyOcid,
  appConfig.userOcid,
  appConfig.fingerprint,
  appConfig.privateKey,
  appConfig.passphrase,
  region
);

export const queueClient = new QueueClient({
  authenticationDetailsProvider: authProvider
});

queueClient.endpoint = appConfig.queueEndpoint;

export const queueConfig = {
  queueId: appConfig.queueId,
  defaultVisibilityInSeconds: appConfig.defaultVisibilityInSeconds,
  defaultTimeoutInSeconds: appConfig.defaultTimeoutInSeconds,
  channelFilter: appConfig.channelFilter
};
