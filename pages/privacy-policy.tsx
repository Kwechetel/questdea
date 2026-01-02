"use client";

import React from "react";
import {
  Container,
  Typography,
  Box,
  Paper,
  Divider,
} from "@mui/material";
import { useTheme, useMediaQuery } from "@mui/material";

export default function PrivacyPolicyPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  return (
    <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "#0a0a0f",
          pt: { xs: "56px", md: "64px" },
          pb: 8,
        }}
      >
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
          <Paper
            elevation={0}
            sx={{
              bgcolor: "#1a1a24",
              p: { xs: 3, md: 5 },
              borderRadius: 2,
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <Typography
              variant="h3"
              component="h1"
              sx={{
                color: "#ffffff",
                fontWeight: 700,
                mb: 3,
                fontSize: { xs: "2rem", md: "2.5rem" },
              }}
            >
              Privacy Policy
            </Typography>

            <Typography
              variant="body2"
              sx={{
                color: "rgba(255, 255, 255, 0.7)",
                mb: 4,
                fontSize: "0.875rem",
              }}
            >
              Last Updated: {new Date().toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </Typography>

            <Divider sx={{ mb: 4, borderColor: "rgba(255, 255, 255, 0.1)" }} />

            <Box sx={{ color: "rgba(255, 255, 255, 0.9)", lineHeight: 1.8 }}>
              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                1. Introduction
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                LASTTE ("we," "our," or "us") is committed to protecting your privacy.
                This Privacy Policy explains how we collect, use, disclose, and safeguard
                your information when you visit our website, use our services, or interact
                with us through our WhatsApp chat widget or other communication channels.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                2. Information We Collect
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                We collect information that you provide directly to us, including:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Contact Information:</strong> Name, email address, phone number
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Communication Data:</strong> Messages sent through our website
                  chat widget, contact forms, or WhatsApp
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Usage Data:</strong> Information about how you interact with our
                  website, including pages visited, time spent, and referring websites
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Technical Data:</strong> IP address, browser type, device
                  information, and cookies
                </li>
              </Box>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                3. How We Use Your Information
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                We use the information we collect to:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  Provide, maintain, and improve our services
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Respond to your inquiries and provide customer support
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Send you administrative information, updates, and marketing
                  communications (with your consent)
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Monitor and analyze usage patterns to improve user experience
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Detect, prevent, and address technical issues and security threats
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Comply with legal obligations and enforce our terms
                </li>
              </Box>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                4. WhatsApp Integration
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                When you use our WhatsApp chat widget:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  Your phone number and messages are processed through Meta's WhatsApp
                  Business API
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  We store your contact information and message history in our secure
                  database
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Your messages are accessible to authorized LASTTE team members for
                  customer support purposes
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  We may send you automated replies and notifications related to your
                  inquiries
                </li>
              </Box>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                By using our WhatsApp chat widget, you acknowledge that your information
                will be processed in accordance with Meta's Privacy Policy and our own
                privacy practices as described in this policy.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                5. Information Sharing and Disclosure
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                We do not sell your personal information. We may share your information
                only in the following circumstances:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Service Providers:</strong> With trusted third-party service
                  providers who assist us in operating our website and conducting our
                  business (e.g., hosting, analytics, email services)
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Meta/WhatsApp:</strong> When you use our WhatsApp integration,
                  your data is processed by Meta in accordance with their privacy policy
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Legal Requirements:</strong> When required by law, court order,
                  or government regulation
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Business Transfers:</strong> In connection with a merger,
                  acquisition, or sale of assets
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>With Your Consent:</strong> When you have given us explicit
                  permission to share your information
                </li>
              </Box>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                6. Data Security
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                We implement appropriate technical and organizational security measures to
                protect your personal information against unauthorized access, alteration,
                disclosure, or destruction. However, no method of transmission over the
                Internet or electronic storage is 100% secure, and we cannot guarantee
                absolute security.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                7. Data Retention
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                We retain your personal information for as long as necessary to fulfill
                the purposes outlined in this Privacy Policy, unless a longer retention
                period is required or permitted by law. When we no longer need your
                information, we will securely delete or anonymize it.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                8. Your Rights
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                Depending on your location, you may have the following rights regarding
                your personal information:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Access:</strong> Request access to your personal information
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Correction:</strong> Request correction of inaccurate or
                  incomplete information
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Deletion:</strong> Request deletion of your personal information
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Objection:</strong> Object to processing of your personal
                  information
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Portability:</strong> Request transfer of your data to another
                  service
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  <strong>Withdraw Consent:</strong> Withdraw consent for data processing
                  where applicable
                </li>
              </Box>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                To exercise these rights, please contact us using the information provided
                in the "Contact Us" section below.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                9. Cookies and Tracking Technologies
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                We use cookies and similar tracking technologies to track activity on our
                website and store certain information. You can instruct your browser to
                refuse all cookies or to indicate when a cookie is being sent. However,
                if you do not accept cookies, you may not be able to use some portions of
                our website.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                10. Children's Privacy
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                Our services are not directed to individuals under the age of 18. We do
                not knowingly collect personal information from children. If you become
                aware that a child has provided us with personal information, please
                contact us, and we will take steps to delete such information.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                11. International Data Transfers
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                Your information may be transferred to and processed in countries other
                than your country of residence. These countries may have data protection
                laws that differ from those in your country. By using our services, you
                consent to the transfer of your information to these countries.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                12. Changes to This Privacy Policy
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                We may update this Privacy Policy from time to time. We will notify you of
                any changes by posting the new Privacy Policy on this page and updating
                the "Last Updated" date. You are advised to review this Privacy Policy
                periodically for any changes.
              </Typography>

              <Typography
                variant="h5"
                sx={{
                  color: "#FF9900",
                  fontWeight: 600,
                  mb: 2,
                  mt: 4,
                  fontSize: { xs: "1.25rem", md: "1.5rem" },
                }}
              >
                13. Contact Us
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                If you have any questions about this Privacy Policy or our data
                practices, please contact us:
              </Typography>
              <Box sx={{ mb: 3, pl: 2 }}>
                <Typography variant="body1" sx={{ fontSize: "0.95rem", mb: 1 }}>
                  <strong>LASTTE</strong>
                </Typography>
                <Typography variant="body1" sx={{ fontSize: "0.95rem", mb: 1 }}>
                  Email: info@lastte.com
                </Typography>
                <Typography variant="body1" sx={{ fontSize: "0.95rem", mb: 1 }}>
                  Website: https://lastte.com
                </Typography>
                <Typography variant="body1" sx={{ fontSize: "0.95rem" }}>
                  WhatsApp: Available through our website chat widget
                </Typography>
              </Box>
            </Box>
          </Paper>
        </Container>
      </Box>
  );
}

