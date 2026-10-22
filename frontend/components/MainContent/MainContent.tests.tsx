import { screen } from "@testing-library/react";
import React from "react";

import {
  createMockConfig,
  createMockMdmConfig,
} from "__mocks__/configMock";
import { createCustomRenderer } from "test/test-utils";

import MainContent from "./MainContent";

const GRAPH_BANNER_TEXT =
  "Your Microsoft Graph client secret is expired, deleted, or has missing " +
  "permissions. Windows Autopilot devices won't sync to Fleet as pending " +
  "hosts. Users with the admin role in Fleet can update the credential.";

const EJBCA_EXPIRED_TEXT = /client certificate of an EJBCA certificate authority \(CA\) has expired/i;
const EJBCA_EXPIRING_TEXT = /client certificate of an EJBCA certificate authority \(CA\) is less than 30 days from expiration/i;

const renderMainContent = ({
  credentialInvalid = false,
  isVppExpired = false,
  isEJBCACertExpired = false,
  willEJBCACertExpire = false,
  isPremiumTier = true,
} = {}) => {
  const render = createCustomRenderer({
    withBackendMock: true,
    context: {
      app: {
        isPremiumTier,
        isVppExpired,
        isEJBCACertExpired,
        willEJBCACertExpire,
        config: createMockConfig({
          mdm: createMockMdmConfig({
            microsoft_graph_credential_invalid: credentialInvalid,
          }),
        }),
      },
    },
  });

  return render(
    <MainContent>
      <div>content</div>
    </MainContent>
  );
};

describe("MainContent app-wide banners", () => {
  it("shows the Microsoft Graph banner on Free when the credential is invalid", () => {
    renderMainContent({ credentialInvalid: true, isPremiumTier: false });
    expect(screen.getByText(GRAPH_BANNER_TEXT)).toBeInTheDocument();
  });

  it("shows the Microsoft Graph banner when the credential is invalid", () => {
    renderMainContent({ credentialInvalid: true });
    expect(screen.getByText(GRAPH_BANNER_TEXT)).toBeInTheDocument();
  });

  it("does not show the banner when the credential is healthy", () => {
    renderMainContent({ credentialInvalid: false });
    expect(screen.queryByText(GRAPH_BANNER_TEXT)).not.toBeInTheDocument();
  });

  it("yields to the VPP banner, which sits above it in the priority order", () => {
    // Only one banner renders at a time.
    renderMainContent({ credentialInvalid: true, isVppExpired: true });
    expect(screen.queryByText(GRAPH_BANNER_TEXT)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Volume Purchasing Program \(VPP\) content token/i)
    ).toBeInTheDocument();
  });

  it("shows the EJBCA banner when a client certificate has expired, or is about to", () => {
    const { unmount } = renderMainContent({ isEJBCACertExpired: true });
    expect(screen.getByText(EJBCA_EXPIRED_TEXT)).toBeInTheDocument();
    unmount();

    renderMainContent({ willEJBCACertExpire: true });
    expect(screen.getByText(EJBCA_EXPIRING_TEXT)).toBeInTheDocument();
  });

  it("shows the EJBCA banner below the VPP banner and above the Microsoft Graph one", () => {
    const { unmount } = renderMainContent({
      isEJBCACertExpired: true,
      isVppExpired: true,
    });
    expect(screen.queryByText(EJBCA_EXPIRED_TEXT)).not.toBeInTheDocument();
    unmount();

    renderMainContent({ isEJBCACertExpired: true, credentialInvalid: true });
    expect(screen.getByText(EJBCA_EXPIRED_TEXT)).toBeInTheDocument();
    expect(screen.queryByText(GRAPH_BANNER_TEXT)).not.toBeInTheDocument();
  });

  it("does not show the EJBCA banner on Fleet Free", () => {
    renderMainContent({ isEJBCACertExpired: true, isPremiumTier: false });
    expect(screen.queryByText(EJBCA_EXPIRED_TEXT)).not.toBeInTheDocument();
  });
});
