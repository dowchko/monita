import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface Props {
  label: string;
  value: number;
  color: string;
}

export default function StatCard({ label, value, color }: Props) {
  return (
    <Paper sx={{ p: 2.5 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography sx={{ fontSize: 34, fontWeight: 700, mt: 0.5, color }}>
        {value.toLocaleString('en-US')}
      </Typography>
    </Paper>
  );
}
