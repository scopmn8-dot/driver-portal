import React, { useState, useEffect, useRef } from "react";
import { apiFetch } from "../utils/api";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  Stack,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  Fab,
  Paper,
  CircularProgress,
  TextField,
  DialogActions,
  Avatar,
} from "@mui/material";
import {
  Navigation as NavigationIcon,
  MyLocation as MyLocationIcon,
  DirectionsCar as CarIcon,
  Route as RouteIcon,
  Speed as SpeedIcon,
  Timer as TimerIcon,
  Refresh as RefreshIcon,
  Login as LoginIcon,
  Logout as LogoutIcon,
  TrackChanges as TrackingIcon,
  Fullscreen as FullscreenIcon,
  FullscreenExit as FullscreenExitIcon
} from "@mui/icons-material";

const DriverPortal = () => {
  // Authentication state
  const [isDriverLoggedIn, setIsDriverLoggedIn] = useState(false);
  const [currentDriver, setCurrentDriver] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");

  // Job and navigation state
  const [assignedJobs, setAssignedJobs] = useState([]);
  const [activeJob, setActiveJob] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [navigationStarted, setNavigationStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Map and directions state
  const [map, setMap] = useState(null);
  const [directionsService, setDirectionsService] = useState(null);
  const [directionsRenderer, setDirectionsRenderer] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Statistics
  const [travelStats, setTravelStats] = useState({
    totalDistance: 0,
    estimatedTime: 0,
    currentSpeed: 0,
    timeToDestination: 0
  });

  const mapRef = useRef(null);
  const watchIdRef = useRef(null);

  // Initialize Google Maps
  useEffect(() => {
    if (window.google && window.google.maps && mapRef.current && isDriverLoggedIn) {
      initializeMap();
    }
  }, [isDriverLoggedIn]);

  // Check if driver is already logged in
  useEffect(() => {
    const driverToken = localStorage.getItem("driverToken");
    const driverData = localStorage.getItem("driverData");
    
    if (driverToken && driverData) {
      setIsDriverLoggedIn(true);
      setCurrentDriver(JSON.parse(driverData));
      fetchDriverJobs(JSON.parse(driverData));
    }
  }, []);

  const initializeMap = () => {
    const mapInstance = new window.google.maps.Map(mapRef.current, {
      zoom: 13,
      center: { lat: 51.5074, lng: -0.1278 }, // Default to London
      mapTypeControl: true,
      streetViewControl: true,
      fullscreenControl: false,
      zoomControl: true,
      styles: [
        {
          featureType: "poi",
          elementType: "labels",
          stylers: [{ visibility: "off" }]
        }
      ]
    });

    const directionsServiceInstance = new window.google.maps.DirectionsService();
    const directionsRendererInstance = new window.google.maps.DirectionsRenderer({
      draggable: false,
      panel: null,
      suppressMarkers: false,
      polylineOptions: {
        strokeColor: "#00ff88",
        strokeWeight: 6,
        strokeOpacity: 0.8
      }
    });

    directionsRendererInstance.setMap(mapInstance);

    setMap(mapInstance);
    setDirectionsService(directionsServiceInstance);
    setDirectionsRenderer(directionsRendererInstance);

    // Get current location
    getCurrentLocation();
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setDriverLocation(location);
          
          if (map) {
            map.setCenter(location);
            
            // Add driver marker
            new window.google.maps.Marker({
              position: location,
              map: map,
              title: "Your Location",
              icon: {
                url: "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`
                  <svg width=\"40\" height=\"40\" viewBox=\"0 0 40 40\" xmlns=\"http://www.w3.org/2000/svg\">
                    <circle cx=\"20\" cy=\"20\" r=\"18\" fill=\"#00ff88\" stroke=\"#fff\" stroke-width=\"4\"/>
                    <circle cx=\"20\" cy=\"20\" r=\"8\" fill=\"#fff\"/>
                    <circle cx=\"20\" cy=\"20\" r=\"4\" fill=\"#00ff88\"/>
                  </svg>
                `),
                scaledSize: new window.google.maps.Size(40, 40),
                anchor: new window.google.maps.Point(20, 20)
              }
            });
          }
        },
        (error) => {
          console.error("Error getting location:", error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    }
  };

  const handleDriverLogin = async () => {
    setLoginError("");
    setLoading(true);

    try {
      const response = await apiFetch("/api/driver/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm)
      });

      if (response.ok) {
        const data = await response.json();
        
        localStorage.setItem("driverToken", data.token);
        localStorage.setItem("driverData", JSON.stringify(data.driver));
        
        setCurrentDriver(data.driver);
        setIsDriverLoggedIn(true);
        setLoginOpen(false);
        setLoginForm({ username: "", password: "" });
        
        fetchDriverJobs(data.driver);
      } else {
        const errorData = await response.json();
        setLoginError(errorData.error || "Login failed");
      }
    } catch (error) {
      setLoginError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchDriverJobs = async (driver) => {
    try {
      const response = await apiFetch(`/api/driver/jobs/${driver.id}`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("driverToken")}` }
      });

      if (response.ok) {
        const jobs = await response.json();
        setAssignedJobs(jobs.filter(job => job.job_status !== "completed"));
      }
    } catch (error) {
      console.error("Error fetching driver jobs:", error);
    }
  };

  const handleDriverLogout = () => {
    localStorage.removeItem("driverToken");
    localStorage.removeItem("driverData");
    setIsDriverLoggedIn(false);
    setCurrentDriver(null);
    setAssignedJobs([]);
  };

  if (!isDriverLoggedIn) {
    return (
      <Box sx={{ p: 3, maxWidth: 400, mx: "auto", mt: 8 }}>
        <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
          <Stack alignItems="center" spacing={3}>
            <Avatar sx={{ 
              width: 64, 
              height: 64, 
              bgcolor: "primary.main",
              mb: 2
            }}>
              <CarIcon sx={{ fontSize: 32 }} />
            </Avatar>
            
            <Typography variant="h4" fontWeight="bold" textAlign="center">
              Driver Portal
            </Typography>
            
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Sign in with your driver credentials to access navigation and job assignments
            </Typography>
            
            <Button
              variant="contained"
              size="large"
              startIcon={<LoginIcon />}
              onClick={() => setLoginOpen(true)}
              fullWidth
              sx={{ borderRadius: 2, py: 1.5 }}
            >
              Driver Sign In
            </Button>
          </Stack>
        </Paper>

        {/* Login Dialog */}
        <Dialog open={loginOpen} onClose={() => setLoginOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Stack direction="row" alignItems="center" spacing={2}>
              <CarIcon color="primary" />
              <Typography variant="h6">Driver Login</Typography>
            </Stack>
          </DialogTitle>
          <DialogContent>
            <Stack spacing={3} sx={{ mt: 1 }}>
              {loginError && (
                <Alert severity="error">{loginError}</Alert>
              )}
              
              <TextField
                label="Driver Username"
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                fullWidth
                variant="outlined"
              />
              
              <TextField
                label="Password"
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                fullWidth
                variant="outlined"
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            <Button onClick={() => setLoginOpen(false)}>Cancel</Button>
            <Button 
              variant="contained" 
              onClick={handleDriverLogin}
              disabled={loading || !loginForm.username || !loginForm.password}
              startIcon={loading ? <CircularProgress size={20} /> : <LoginIcon />}
            >
              {loading ? "Signing In..." : "Sign In"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    );
  }

  return (
    <Box sx={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <Paper 
        elevation={2} 
        sx={{ 
          p: 2, 
          zIndex: 1000,
          borderRadius: 0,
          background: "linear-gradient(135deg, #00ff88 0%, #00cc66 100%)"
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={2}>
            <Avatar sx={{ bgcolor: "white", color: "black" }}>
              {currentDriver?.name?.charAt(0) || "D"}
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ color: "white", fontWeight: 700 }}>
                {currentDriver?.name || "Driver"}
              </Typography>
              <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.8)" }}>
                {navigationStarted ? "Navigation Active" : "Ready for Jobs"}
              </Typography>
            </Box>
          </Stack>
          
          <Stack direction="row" spacing={1}>
            <IconButton 
              onClick={() => fetchDriverJobs(currentDriver)}
              sx={{ 
                bgcolor: "rgba(255,255,255,0.2)", 
                color: "white",
                "&:hover": { bgcolor: "rgba(255,255,255,0.3)" }
              }}
            >
              <RefreshIcon />
            </IconButton>
            
            <IconButton 
              onClick={handleDriverLogout}
              sx={{ 
                bgcolor: "rgba(255,255,255,0.2)", 
                color: "white",
                "&:hover": { bgcolor: "rgba(255,255,255,0.3)" }
              }}
            >
              <LogoutIcon />
            </IconButton>
          </Stack>
        </Stack>
      </Paper>

      <Box sx={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Jobs Panel */}
        <Paper 
          elevation={1} 
          sx={{ 
            width: 350, 
            borderRadius: 0,
            overflow: "auto",
            borderRight: 1,
            borderColor: "divider"
          }}
        >
          <Box sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Your Jobs ({assignedJobs.length})
            </Typography>
            
            {assignedJobs.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                No jobs assigned. Check back later or contact dispatch.
              </Alert>
            ) : (
              <Stack spacing={2}>
                {assignedJobs.map((job) => (
                  <Card key={job.job_id} elevation={1} sx={{ borderRadius: 2 }}>
                    <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                      <Stack spacing={1}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                          <Typography variant="subtitle1" fontWeight="600">
                            {job.job_id}
                          </Typography>
                          <Chip 
                            label={job.job_status || "pending"} 
                            size="small" 
                            color={job.job_status === "active" ? "primary" : "default"}
                          />
                        </Stack>
                        
                        <Typography variant="body2" color="text.secondary">
                          Vehicle: {job.VRM}
                        </Typography>
                        
                        <Box>
                          <Typography variant="caption" color="primary.main" fontWeight="600">
                            PICKUP:
                          </Typography>
                          <Typography variant="body2">
                            {job.collection_full_address || `${job.collection_address_1}, ${job.collection_town_city}`}
                          </Typography>
                        </Box>
                        
                        <Box>
                          <Typography variant="caption" color="secondary.main" fontWeight="600">
                            DELIVERY:
                          </Typography>
                          <Typography variant="body2">
                            {job.delivery_full_address || `${job.delivery_address_1}, ${job.delivery_town_city}`}
                          </Typography>
                        </Box>
                        
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<NavigationIcon />}
                          fullWidth
                          disabled={loading}
                        >
                          Start Navigation
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            )}
          </Box>
        </Paper>

        {/* Map Area */}
        <Box sx={{ flex: 1, position: "relative" }}>
          <div 
            ref={mapRef} 
            style={{ 
              width: "100%", 
              height: "100%",
              borderRadius: 0
            }} 
          />
          
          {/* Location Button */}
          <Fab
            color="primary"
            size="medium"
            onClick={getCurrentLocation}
            sx={{
              position: "absolute",
              bottom: 24,
              right: 24,
              bgcolor: "primary.main",
              "&:hover": { bgcolor: "primary.dark" }
            }}
          >
            <MyLocationIcon />
          </Fab>
        </Box>
      </Box>
    </Box>
  );
};

export default DriverPortal;
