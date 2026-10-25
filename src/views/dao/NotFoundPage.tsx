import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

export default function NotFoundPage({ message = 'This page does not exist.' }: { message?: string }) {
  return (
    <Box sx={{ py: 6, textAlign: 'center' }}>
      <Typography variant="h2" gutterBottom>
        Not found
      </Typography>
      <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
        {message}
      </Typography>
      <Button component={RouterLink} to="/overview" variant="outlined">
        Back to overview
      </Button>
    </Box>
  );
}
