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

export default function TermsOfServicePage() {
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
              Terms of Service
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
                1. Acceptance of Terms
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                By accessing and using the LASTTE website, services, or WhatsApp chat
                widget, you accept and agree to be bound by the terms and provision of
                this agreement. If you do not agree to abide by the above, please do not
                use this service.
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
                2. Use License
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                Permission is granted to temporarily access the materials on LASTTE's
                website for personal, non-commercial transitory viewing only. This is the
                grant of a license, not a transfer of title, and under this license you
                may not:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  Modify or copy the materials
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Use the materials for any commercial purpose or for any public display
                  (commercial or non-commercial)
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Attempt to decompile or reverse engineer any software contained on
                  LASTTE's website
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Remove any copyright or other proprietary notations from the materials
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Transfer the materials to another person or "mirror" the materials on
                  any other server
                </li>
              </Box>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                This license shall automatically terminate if you violate any of these
                restrictions and may be terminated by LASTTE at any time.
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
                3. Services Description
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                LASTTE provides digital design, development, and consulting services. Our
                website serves as a platform to:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  Showcase our portfolio, case studies, and insights
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Provide information about our services and expertise
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Enable communication through contact forms and WhatsApp chat widget
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Allow clients to access their project information (for registered
                  clients)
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
                4. User Accounts
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                If you create an account on our website, you are responsible for:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  Maintaining the security of your account and password
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  All activities that occur under your account
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Providing accurate and complete information
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Notifying us immediately of any unauthorized use of your account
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
                5. WhatsApp Chat Widget
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                When using our WhatsApp chat widget:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  You agree to provide accurate contact information
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  You understand that your messages will be stored and accessible to
                  authorized LASTTE team members
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  You agree not to send spam, abusive, or inappropriate content
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  You acknowledge that automated replies may be sent to your messages
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  You understand that your use of the widget is also subject to Meta's
                  Terms of Service and Privacy Policy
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
                6. Prohibited Uses
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                You agree not to use our services to:
              </Typography>
              <Box component="ul" sx={{ pl: 3, mb: 3 }}>
                <li style={{ marginBottom: "0.5rem" }}>
                  Violate any applicable laws or regulations
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Infringe upon the rights of others
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Transmit any harmful, offensive, or illegal content
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Attempt to gain unauthorized access to our systems or data
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Interfere with or disrupt our services or servers
                </li>
                <li style={{ marginBottom: "0.5rem" }}>
                  Use automated systems to access our website without permission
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
                7. Intellectual Property
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                All content on the LASTTE website, including but not limited to text,
                graphics, logos, images, and software, is the property of LASTTE or its
                content suppliers and is protected by copyright, trademark, and other
                intellectual property laws. You may not use, reproduce, or distribute any
                content from this website without our prior written permission.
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
                8. Disclaimer
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                The materials on LASTTE's website are provided on an 'as is' basis. LASTTE
                makes no warranties, expressed or implied, and hereby disclaims and
                negates all other warranties including, without limitation, implied
                warranties or conditions of merchantability, fitness for a particular
                purpose, or non-infringement of intellectual property or other violation
                of rights.
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                Further, LASTTE does not warrant or make any representations concerning
                the accuracy, likely results, or reliability of the use of the materials
                on its website or otherwise relating to such materials or on any sites
                linked to this site.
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
                9. Limitations of Liability
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                In no event shall LASTTE or its suppliers be liable for any damages
                (including, without limitation, damages for loss of data or profit, or due
                to business interruption) arising out of the use or inability to use the
                materials on LASTTE's website, even if LASTTE or a LASTTE authorized
                representative has been notified orally or in writing of the possibility
                of such damage.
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
                10. Accuracy of Materials
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                The materials appearing on LASTTE's website could include technical,
                typographical, or photographic errors. LASTTE does not warrant that any
                of the materials on its website are accurate, complete, or current. LASTTE
                may make changes to the materials contained on its website at any time
                without notice.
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
                11. Links to Third-Party Sites
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                LASTTE has not reviewed all of the sites linked to our website and is not
                responsible for the contents of any such linked site. The inclusion of
                any link does not imply endorsement by LASTTE of the site. Use of any such
                linked website is at the user's own risk.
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
                12. Modifications
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                LASTTE may revise these terms of service for its website at any time
                without notice. By using this website, you are agreeing to be bound by the
                then current version of these terms of service.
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
                13. Governing Law
              </Typography>
              <Typography variant="body1" sx={{ mb: 3, fontSize: "0.95rem" }}>
                These terms and conditions are governed by and construed in accordance
                with applicable laws, and you irrevocably submit to the exclusive
                jurisdiction of the courts in that location.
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
                14. Contact Information
              </Typography>
              <Typography variant="body1" sx={{ mb: 2, fontSize: "0.95rem" }}>
                If you have any questions about these Terms of Service, please contact
                us:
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

