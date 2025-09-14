import React, { useState, useRef } from 'react';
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
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Avatar,
  Stack,
  MenuItem,
  FormControl,
  InputLabel,
  Select
} from '@mui/material';
import {
  CloudUpload,
  Description,
  Delete,
  Download,
  Visibility,
  Add,
  ExpandMore,
  LocalHospital,
  Medication,
  Assignment,
  DateRange,
  Person
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';

const HealthRecordsPage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([
    {
      id: 1,
      type: 'prescription',
      title: 'Blood Pressure Medication',
      date: '2025-08-25',
      doctor: 'Dr. Priya Sharma',
      description: 'Prescribed for high blood pressure management',
      file: 'prescription_aug_2025.pdf',
      fileSize: '1.2 MB'
    },
    {
      id: 2,
      type: 'lab_report',
      title: 'Blood Test Report',
      date: '2025-08-20',
      doctor: 'Rural Health Clinic',
      description: 'Complete blood count and lipid profile',
      file: 'blood_test_report.pdf',
      fileSize: '850 KB'
    },
    {
      id: 3,
      type: 'vaccination',
      title: 'COVID-19 Booster',
      date: '2025-08-15',
      doctor: 'Government Health Center',
      description: 'Third dose of COVID-19 vaccine',
      file: 'covid_vaccination_certificate.pdf',
      fileSize: '450 KB'
    }
  ]);
  
  const [uploadDialog, setUploadDialog] = useState(false);
  const [newRecord, setNewRecord] = useState({
    type: 'prescription',
    title: '',
    doctor: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef();

  const recordTypes = [
    { value: 'prescription', label: 'Prescription', icon: <Medication />, color: '#2196f3' },
    { value: 'lab_report', label: 'Lab Report', icon: <Assignment />, color: '#4caf50' },
    { value: 'vaccination', label: 'Vaccination', icon: <LocalHospital />, color: '#ff9800' },
    { value: 'consultation', label: 'Consultation Notes', icon: <Person />, color: '#9c27b0' },
    { value: 'other', label: 'Other', icon: <Description />, color: '#607d8b' }
  ];

  const getRecordTypeInfo = (type) => {
    return recordTypes.find(t => t.value === type) || recordTypes[recordTypes.length - 1];
  };

  const handleUpload = () => {
    if (!newRecord.title || !newRecord.doctor || !selectedFile) {
      alert('Please fill all required fields and select a file');
      return;
    }

    // Simulate file upload
    const newRecordData = {
      id: records.length + 1,
      ...newRecord,
      file: selectedFile.name,
      fileSize: (selectedFile.size / 1024 / 1024).toFixed(2) + ' MB'
    };

    setRecords([newRecordData, ...records]);
    setUploadDialog(false);
    setNewRecord({
      type: 'prescription',
      title: '',
      doctor: '',
      description: '',
      date: new Date().toISOString().split('T')[0]
    });
    setSelectedFile(null);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        alert('Please upload only PDF or image files (JPG, PNG)');
        return;
      }
      
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert('File size should not exceed 10MB');
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this record?')) {
      setRecords(records.filter(record => record.id !== id));
    }
  };

  const handleView = (record) => {
    alert(`Viewing ${record.title}\nFile: ${record.file}`);
    // In real implementation, this would open the file
  };

  const handleDownload = (record) => {
    alert(`Downloading ${record.file}`);
    // In real implementation, this would download the file
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          📂 Health Records
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setUploadDialog(true)}
          size="large"
        >
          Upload New Record
        </Button>
      </Box>

      {/* Records Summary */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {recordTypes.slice(0, 4).map((type) => {
          const count = records.filter(r => r.type === type.value).length;
          return (
            <Grid item xs={12} sm={6} md={3} key={type.value}>
              <Card sx={{ bgcolor: type.color + '10', borderLeft: `4px solid ${type.color}` }}>
                <CardContent sx={{ display: 'flex', alignItems: 'center' }}>
                  <Avatar sx={{ bgcolor: type.color, mr: 2 }}>
                    {type.icon}
                  </Avatar>
                  <Box>
                    <Typography variant="h6">{count}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      {type.label}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Records List */}
      <Paper elevation={1}>
        <Box sx={{ p: 2, borderBottom: '1px solid #eee' }}>
          <Typography variant="h6">Your Medical Records</Typography>
        </Box>
        
        {records.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Description sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No records found
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              Upload your medical records to keep track of your health history
            </Typography>
            <Button
              variant="contained"
              startIcon={<CloudUpload />}
              onClick={() => setUploadDialog(true)}
            >
              Upload Your First Record
            </Button>
          </Box>
        ) : (
          <List>
            {records.map((record, index) => {
              const typeInfo = getRecordTypeInfo(record.type);
              return (
                <React.Fragment key={record.id}>
                  <ListItem sx={{ py: 2 }}>
                    <ListItemIcon>
                      <Avatar sx={{ bgcolor: typeInfo.color }}>
                        {typeInfo.icon}
                      </Avatar>
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="h6">{record.title}</Typography>
                          <Chip
                            label={typeInfo.label}
                            size="small"
                            sx={{ bgcolor: typeInfo.color + '20', color: typeInfo.color }}
                          />
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                            <DateRange fontSize="small" sx={{ mr: 0.5 }} />
                            {record.date} • Dr. {record.doctor}
                          </Typography>
                          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                            {record.description}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            📎 {record.file} ({record.fileSize})
                          </Typography>
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Stack direction="row" spacing={1}>
                        <IconButton onClick={() => handleView(record)} color="primary">
                          <Visibility />
                        </IconButton>
                        <IconButton onClick={() => handleDownload(record)} color="primary">
                          <Download />
                        </IconButton>
                        <IconButton onClick={() => handleDelete(record.id)} color="error">
                          <Delete />
                        </IconButton>
                      </Stack>
                    </ListItemSecondaryAction>
                  </ListItem>
                  {index < records.length - 1 && <Divider />}
                </React.Fragment>
              );
            })}
          </List>
        )}
      </Paper>

      {/* Upload Dialog */}
      <Dialog open={uploadDialog} onClose={() => setUploadDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Upload New Health Record</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Record Type"
                value={newRecord.type}
                onChange={(e) => setNewRecord({ ...newRecord, type: e.target.value })}
              >
                {recordTypes.map((type) => (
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
                fullWidth
                label="Date"
                type="date"
                value={newRecord.date}
                onChange={(e) => setNewRecord({ ...newRecord, date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Record Title"
                value={newRecord.title}
                onChange={(e) => setNewRecord({ ...newRecord, title: e.target.value })}
                placeholder="e.g., Blood Test Report, Prescription for Diabetes"
                required
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Doctor/Healthcare Provider"
                value={newRecord.doctor}
                onChange={(e) => setNewRecord({ ...newRecord, doctor: e.target.value })}
                placeholder="e.g., Dr. John Smith, City Hospital"
                required
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Description"
                value={newRecord.description}
                onChange={(e) => setNewRecord({ ...newRecord, description: e.target.value })}
                placeholder="Brief description of the record..."
              />
            </Grid>
            
            <Grid item xs={12}>
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
              />
              <Button
                variant="outlined"
                fullWidth
                startIcon={<CloudUpload />}
                onClick={() => fileInputRef.current.click()}
                sx={{ py: 2 }}
              >
                {selectedFile ? `Selected: ${selectedFile.name}` : 'Choose File (PDF, JPG, PNG)'}
              </Button>
              {selectedFile && (
                <Alert severity="success" sx={{ mt: 1 }}>
                  File selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                </Alert>
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpload}>
            Upload Record
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default HealthRecordsPage;
