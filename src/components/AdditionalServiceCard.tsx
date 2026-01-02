import React from "react";
import { Card, Typography, Box, Chip } from "@mui/material";

interface AdditionalServiceCardProps {
  title: string;
  price: string;
  description: string;
  features: string[];
  deliverables?: string | null;
  bestFor?: string | null;
  outcome?: string | null;
  icon?: string | null;
  color: string;
  colorDark: string;
}

const AdditionalServiceCard: React.FC<AdditionalServiceCardProps> = ({
  title,
  price,
  description,
  features,
  deliverables,
  bestFor,
  outcome,
  icon,
  color,
  colorDark,
}) => {
  return (
    <Card
      sx={{
        p: 3,
        borderRadius: 3,
        boxShadow: `0 4px 20px ${color}26`,
        width: "100%",
        height: "100%",
        minHeight: { xs: "auto", md: 500 },
        display: "flex",
        flexDirection: "column",
        borderTop: `4px solid ${color}`,
        background: "#fff",
        position: "relative",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        "&:hover": {
          transform: "translateY(-8px)",
          boxShadow: `0 12px 40px ${color}40`,
          borderTopColor: colorDark,
        },
      }}
    >
      {/* Icon and Title */}
      <Box sx={{ display: "flex", alignItems: "flex-start", mb: 2 }}>
        {icon && (
          <Box
            sx={{
              fontSize: 40,
              mr: 2,
              lineHeight: 1,
            }}
          >
            {icon}
          </Box>
        )}
        <Box sx={{ flex: 1 }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: "#1A1A2E",
              mb: 0.5,
              fontSize: "1.25rem",
            }}
          >
            {title}
          </Typography>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              color: color,
              fontSize: "1.1rem",
              mb: 1,
            }}
            dangerouslySetInnerHTML={{ __html: price }}
          />
        </Box>
      </Box>

      {/* Description */}
      <Typography
        variant="body1"
        sx={{
          color: "#6B7280",
          mb: 2,
          fontSize: "0.95rem",
          lineHeight: 1.6,
        }}
      >
        {description}
      </Typography>

      {/* Features */}
      <Box sx={{ mb: 2, flex: 1 }}>
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 600,
            color: "#1A1A2E",
            mb: 1,
            fontSize: "0.875rem",
          }}
        >
          What's Included:
        </Typography>
        <Box component="ul" sx={{ m: 0, pl: 2.5, listStyle: "none" }}>
          {features.map((feature, index) => (
            <Box
              component="li"
              key={index}
              sx={{
                position: "relative",
                pl: 1.5,
                mb: 0.75,
                color: "#4B5563",
                fontSize: "0.875rem",
                lineHeight: 1.5,
                "&::before": {
                  content: '"✓"',
                  position: "absolute",
                  left: 0,
                  color: color,
                  fontWeight: 700,
                },
              }}
            >
              {feature}
            </Box>
          ))}
        </Box>
      </Box>

      {/* Deliverables */}
      {deliverables && (
        <Box sx={{ mb: 2 }}>
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 600,
              color: "#1A1A2E",
              mb: 0.5,
              fontSize: "0.875rem",
            }}
          >
            Deliverables:
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: "#6B7280",
              fontSize: "0.85rem",
              lineHeight: 1.5,
            }}
          >
            {deliverables}
          </Typography>
        </Box>
      )}

      {/* Best For */}
      {bestFor && (
        <Box sx={{ mb: 2 }}>
          <Chip
            label={`Best for: ${bestFor}`}
            size="small"
            sx={{
              bgcolor: `${color}15`,
              color: colorDark,
              fontWeight: 600,
              fontSize: "0.75rem",
              height: 24,
            }}
          />
        </Box>
      )}

      {/* Outcome */}
      {outcome && (
        <Box
          sx={{
            mt: "auto",
            pt: 2,
            borderTop: "1px solid rgba(0,0,0,0.08)",
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: "#1A1A2E",
              fontWeight: 600,
              fontSize: "0.875rem",
              mb: 0.5,
            }}
          >
            Outcome:
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: "#6B7280",
              fontSize: "0.85rem",
              lineHeight: 1.5,
            }}
          >
            {outcome}
          </Typography>
        </Box>
      )}
    </Card>
  );
};

export default AdditionalServiceCard;

