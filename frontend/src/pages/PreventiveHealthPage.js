import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Alert,
  Paper,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Avatar,
  Badge,
  Stack,
  Divider,
  MenuItem,
  FormControl,
  InputLabel,
  Select
} from '@mui/material';
import {
  Notifications,
  NotificationsActive,
  Vaccines,
  PregnantWoman,
  Favorite,
  Schedule,
  Add,
  Edit,
  Delete,
  ExpandMore,
  Warning,
  CheckCircle,
  Info,
  Phone,
  LocalHospital,
  ChildCare,
  Person,
  FitnessCenter
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const PreventiveHealthPage = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([
    {
      id: 1,
      type: 'vaccination',
      title: 'Annual Flu Vaccination',
      description: 'Time for your yearly flu shot to protect against seasonal influenza',
      dueDate: '2025-09-15',
      priority: 'medium',
      isActive: true,
      category: 'General Health',
      reminderDays: 7,
      location: 'Any nearby health center'
    },
    {
      id: 2,
      type: 'maternal',
      title: 'Prenatal Checkup',
      description: 'Regular prenatal appointment for expecting mothers',
      dueDate: '2025-09-01',
      priority: 'high',
      isActive: true,
      category: 'Maternal Care',
      reminderDays: 3,
      location: 'Women\'s Health Clinic'
    },
    {
      id: 3,
      type: 'chronic',
      title: 'Diabetes Blood Sugar Check',
      description: 'Monthly blood glucose monitoring for diabetes management',
      dueDate: '2025-08-30',
      priority: 'high',
      isActive: true,
      category: 'Chronic Disease',
      reminderDays: 1,
      location: 'Local lab or clinic'
    },
    {
      id: 4,
      type: 'general',
      title: 'Blood Pressure Check',
      description: 'Routine blood pressure monitoring for cardiovascular health',
      dueDate: '2025-09-10',
      priority: 'medium',
      isActive: true,
      category: 'Cardiovascular',
      reminderDays: 5,
      location: 'Any health center'
    }
  ]);

  const [newAlert, setNewAlert] = useState({
    type: 'general',
    title: '',
    description: '',
    dueDate: '',
    priority: 'medium',
    reminderDays: 7,
    location: '',
    category: 'General Health'
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAlert, setEditingAlert] = useState(null);

  const alertTypes = [
    { value: 'vaccination', label: 'Vaccination', icon: <Vaccines />, color: '#4caf50' },
    { value: 'maternal', label: 'Maternal Care', icon: <PregnantWoman />, color: '#e91e63' },
    { value: 'chronic', label: 'Chronic Disease', icon: <Favorite />, color: '#f44336' },
    { value: 'general', label: 'General Health', icon: <LocalHospital />, color: '#2196f3' },
    { value: 'pediatric', label: 'Child Care', icon: <ChildCare />, color: '#ff9800' },
    { value: 'senior', label: 'Senior Care', icon: <Person />, color: '#9c27b0' }
  ];

  const priorityColors = {
    high: '#f44336',
    medium: '#ff9800',
    low: '#4caf50'
  };

  const getAlertTypeInfo = (type) => {
    return alertTypes.find(t => t.value === type) || alertTypes[3];
  };

  const getDaysUntilDue = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getUpcomingAlerts = () => {
    return alerts.filter(alert => {
      const daysUntil = getDaysUntilDue(alert.dueDate);
      return alert.isActive && daysUntil <= alert.reminderDays && daysUntil >= 0;
    });
  };

  const getOverdueAlerts = () => {
    return alerts.filter(alert => {
      const daysUntil = getDaysUntilDue(alert.dueDate);
      return alert.isActive && daysUntil < 0;
    });
  };

  const handleSaveAlert = () => {
    if (!newAlert.title || !newAlert.dueDate) {
      alert('Please fill all required fields');
      return;
    }

    if (editingAlert) {
      setAlerts(alerts.map(alert => 
        alert.id === editingAlert.id 
          ? { ...newAlert, id: editingAlert.id }
          : alert
      ));
    } else {
      const alertData = {
        ...newAlert,
        id: alerts.length + 1,
        isActive: true
      };
      setAlerts([...alerts, alertData]);
    }

    setDialogOpen(false);
    setEditingAlert(null);
    setNewAlert({
      type: 'general',
      title: '',
      description: '',
      dueDate: '',
      priority: 'medium',
      reminderDays: 7,
      location: '',
      category: 'General Health'
    });
  };

  const handleEditAlert = (alert) => {
    setNewAlert(alert);
    setEditingAlert(alert);
    setDialogOpen(true);
  };

  const handleDeleteAlert = (id) => {
    if (window.confirm('Are you sure you want to delete this alert?')) {
      setAlerts(alerts.filter(alert => alert.id !== id));
    }
  };

  const toggleAlert = (id) => {
    setAlerts(alerts.map(alert =>
      alert.id === id ? { ...alert, isActive: !alert.isActive } : alert
    ));
  };

  const upcomingAlerts = getUpcomingAlerts();
  const overdueAlerts = getOverdueAlerts();

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Badge badgeContent={upcomingAlerts.length + overdueAlerts.length} color="error">
            <NotificationsActive sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
          </Badge>
          <Typography variant="h4" component="h1">
            🔔 Preventive Health Alerts
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setDialogOpen(true)}
          size="large"
        >
          Add New Alert
        </Button>
      </Box>

      {/* Alert Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ bgcolor: '#f44336', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Warning sx={{ fontSize: 40, mr: 2 }} />
                <Box>
                  <Typography variant="h4">{overdueAlerts.length}</Typography>
                  <Typography variant="body1">Overdue Alerts</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card sx={{ bgcolor: '#ff9800', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Schedule sx={{ fontSize: 40, mr: 2 }} />
                <Box>
                  <Typography variant="h4">{upcomingAlerts.length}</Typography>
                  <Typography variant="body1">Upcoming Alerts</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card sx={{ bgcolor: '#4caf50', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CheckCircle sx={{ fontSize: 40, mr: 2 }} />
                <Box>
                  <Typography variant="h4">{alerts.filter(a => a.isActive).length}</Typography>
                  <Typography variant="body1">Active Alerts</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Urgent Alerts */}
      {overdueAlerts.length > 0 && (
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            ⚠️ Urgent: {overdueAlerts.length} overdue health checkup(s)
          </Typography>
          <List dense>
            {overdueAlerts.map(alert => (
              <ListItem key={alert.id} sx={{ py: 0 }}>
                <ListItemText
                  primary={alert.title}
                  secondary={`Overdue by ${Math.abs(getDaysUntilDue(alert.dueDate))} days`}
                />
                <Button size="small" variant="contained" color="error">
                  Schedule Now
                </Button>
              </ListItem>
            ))}
          </List>
        </Alert>
      )}

      {/* Upcoming Alerts */}
      {upcomingAlerts.length > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            📅 Upcoming Health Reminders
          </Typography>
          <List dense>
            {upcomingAlerts.map(alert => {
              const daysUntil = getDaysUntilDue(alert.dueDate);
              return (
                <ListItem key={alert.id} sx={{ py: 0 }}>
                  <ListItemText
                    primary={alert.title}
                    secondary={`Due in ${daysUntil} day(s) - ${alert.dueDate}`}
                  />
                  <Button size="small" variant="outlined">
                    View Details
                  </Button>
                </ListItem>
              );
            })}
          </List>
        </Alert>
      )}

      {/* All Alerts List */}
      <Paper elevation={1}>
        <Box sx={{ p: 2, borderBottom: '1px solid #eee' }}>
          <Typography variant="h6">All Health Alerts</Typography>
        </Box>

        {alerts.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Notifications sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No health alerts set
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              Create personalized health reminders to stay on top of your preventive care
            </Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setDialogOpen(true)}
            >
              Create Your First Alert
            </Button>
          </Box>
        ) : (
          <List>
            {alerts.map((alert, index) => {
              const typeInfo = getAlertTypeInfo(alert.type);
              const daysUntil = getDaysUntilDue(alert.dueDate);
              const isOverdue = daysUntil < 0;
              const isUpcoming = daysUntil <= alert.reminderDays && daysUntil >= 0;
              
              return (
                <React.Fragment key={alert.id}>
                  <ListItem sx={{ py: 2 }}>
                    <ListItemIcon>
                      <Avatar sx={{ bgcolor: typeInfo.color }}>
                        {typeInfo.icon}
                      </Avatar>
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="h6">{alert.title}</Typography>
                          <Chip
                            label={alert.priority.toUpperCase()}
                            size="small"
                            sx={{ 
                              bgcolor: priorityColors[alert.priority] + '20', 
                              color: priorityColors[alert.priority],
                              fontWeight: 'bold'
                            }}
                          />
                          {isOverdue && <Chip label="OVERDUE" color="error" size="small" />}
                          {isUpcoming && <Chip label="UPCOMING" color="warning" size="small" />}
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="body2" sx={{ mt: 0.5 }}>
                            {alert.description}
                          </Typography>
                          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                            📅 Due: {alert.dueDate} 
                            {isOverdue ? ` (${Math.abs(daysUntil)} days overdue)` : 
                             daysUntil > 0 ? ` (in ${daysUntil} days)` : ' (Today)'}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            📍 {alert.location}
                          </Typography>
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <FormControlLabel
                          control={
                            <Switch
                              checked={alert.isActive}
                              onChange={() => toggleAlert(alert.id)}
                              size="small"
                            />
                          }
                          label=""
                        />
                        <IconButton onClick={() => handleEditAlert(alert)} color="primary">
                          <Edit />
                        </IconButton>
                        <IconButton onClick={() => handleDeleteAlert(alert.id)} color="error">
                          <Delete />
                        </IconButton>
                      </Stack>
                    </ListItemSecondaryAction>
                  </ListItem>
                  {index < alerts.length - 1 && <Divider />}
                </React.Fragment>
              );
            })}
          </List>
        )}
      </Paper>

      {/* Add/Edit Alert Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingAlert ? 'Edit Health Alert' : 'Add New Health Alert'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Alert Type"
                value={newAlert.type}
                onChange={(e) => setNewAlert({ ...newAlert, type: e.target.value })}
              >
                {alertTypes.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      {type.icon}
                      <Typography sx={{ ml: 1 }}>{type.label}</Typography>
                    </Box>
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Priority"
                value={newAlert.priority}
                onChange={(e) => setNewAlert({ ...newAlert, priority: e.target.value })}
              >
                <MenuItem value="low">Low</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="high">High</MenuItem>
              </TextField>
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Alert Title"
                value={newAlert.title}
                onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                placeholder="e.g., Annual Blood Test, Vaccination Reminder"
                required
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description"
                value={newAlert.description}
                onChange={(e) => setNewAlert({ ...newAlert, description: e.target.value })}
                placeholder="Detailed description of the health checkup or procedure..."
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Due Date"
                type="date"
                value={newAlert.dueDate}
                onChange={(e) => setNewAlert({ ...newAlert, dueDate: e.target.value })}
                InputLabelProps={{ shrink: true }}
                required
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Reminder Days Before"
                type="number"
                value={newAlert.reminderDays}
                onChange={(e) => setNewAlert({ ...newAlert, reminderDays: parseInt(e.target.value) })}
                inputProps={{ min: 1, max: 365 }}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Location/Healthcare Provider"
                value={newAlert.location}
                onChange={(e) => setNewAlert({ ...newAlert, location: e.target.value })}
                placeholder="e.g., City Hospital, Local Health Center"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveAlert}>
            {editingAlert ? 'Update Alert' : 'Create Alert'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default PreventiveHealthPage;
