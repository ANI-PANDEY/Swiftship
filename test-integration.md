# Integration Test Guide

## 🛠️ Fix 1: Order Details After Placing Order

### Test Steps:
1. **Start the application**
   ```bash
   npm run dev
   ```

2. **Navigate to Book Delivery page**
   - Go to `http://localhost:3000/book`
   - If not authenticated, you'll be redirected to sign-in

3. **Sign in with Google**
   - Click "Sign In" button
   - Select "Continue with Google"
   - Complete Google OAuth flow

4. **Fill out delivery form**
   - Fill all required fields:
     - Sender details (name, phone, email, address)
     - Recipient details (name, phone, email, address)
     - Package details (size, weight, description, value)
     - Delivery type (standard, express, etc.)

5. **Submit order**
   - Click "Book Delivery" button
   - Should see loading state
   - Should redirect to `/order-confirmation/[orderId]`

6. **Verify order confirmation page**
   - Should display OrderSummary component
   - Should show complete order details
   - Should display order ID, pricing, timeline

### Expected Results:
✅ Order is created in database
✅ User is redirected to confirmation page
✅ Full order details are displayed
✅ Order ID is generated and shown

---

## 🔑 Fix 2: Google Authentication (Gmail Sign-In)

### Test Steps:
1. **Test Google Sign-In Flow**
   - Go to `http://localhost:3000/auth/signin`
   - Click "Continue with Google"
   - Should open Google account selection popup
   - Select Google account
   - Should redirect back to application

2. **Verify user creation/login**
   - Check MongoDB `users` collection
   - User should be created with Google profile data
   - JWT token should be stored in localStorage

3. **Test authenticated navigation**
   - Navigation should show user avatar/dropdown
   - Should display user name and email
   - Should show "Sign Out" option

4. **Test dashboard access**
   - Go to `http://localhost:3000/dashboard`
   - Should display personalized dashboard
   - Should show user's name and loyalty tier

5. **Test sign out**
   - Click user dropdown → "Sign Out"
   - Should clear session and redirect to home
   - Should remove JWT token from localStorage

### Expected Results:
✅ Google OAuth popup opens correctly
✅ User account is created/updated in MongoDB
✅ JWT token is generated and stored
✅ Navigation shows authenticated state
✅ Dashboard displays user-specific data
✅ Sign out works correctly

---

## 🔧 Environment Setup Required

### 1. MongoDB Connection
```env
MONGODB_URI=mongodb://localhost:27017/swiftship
```

### 2. NextAuth Configuration
```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here
```

### 3. Google OAuth Setup
```env
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

### 4. JWT Secret
```env
JWT_SECRET=your-jwt-secret-key
```

---

## 🐛 Common Issues & Solutions

### Issue 1: Google OAuth not working
**Solution:** 
- Verify Google OAuth credentials in Google Cloud Console
- Ensure redirect URI is set to `http://localhost:3000/api/auth/callback/google`
- Check NEXTAUTH_URL matches your domain

### Issue 2: Order creation fails
**Solution:**
- Verify MongoDB connection
- Check JWT token is being sent in Authorization header
- Ensure user is authenticated before booking

### Issue 3: Order confirmation page not showing
**Solution:**
- Check if OrderSummary component exists
- Verify order ID is being passed correctly
- Check API endpoint `/api/orders/[orderId]` is working

### Issue 4: Session not persisting
**Solution:**
- Verify NEXTAUTH_SECRET is set
- Check SessionProvider is wrapping the app
- Ensure cookies are enabled in browser

---

## 📋 Manual Testing Checklist

### Authentication Flow:
- [ ] Sign-in page loads correctly
- [ ] Google OAuth button works
- [ ] Google popup opens and allows account selection
- [ ] User is redirected back after successful auth
- [ ] User data is stored in MongoDB
- [ ] JWT token is generated and stored
- [ ] Navigation shows authenticated state
- [ ] Dashboard is accessible
- [ ] Sign out works correctly

### Order Flow:
- [ ] Book delivery page requires authentication
- [ ] Form validation works
- [ ] Order submission creates database record
- [ ] User is redirected to confirmation page
- [ ] Order details are displayed correctly
- [ ] Order ID is generated and shown
- [ ] Pricing calculation is correct
- [ ] Timeline/status is initialized

### Integration:
- [ ] Authenticated users can place orders
- [ ] Orders are linked to user accounts
- [ ] Dashboard shows user's orders
- [ ] Order tracking works with authentication
- [ ] User profile shows order history

---

## 🚀 Success Criteria

Both fixes are considered successful when:

1. **Order Details Fix:**
   - ✅ Orders are saved to database with full details
   - ✅ Users are redirected to confirmation page after booking
   - ✅ OrderSummary component displays complete order information
   - ✅ Order ID, pricing, and timeline are shown correctly

2. **Google Authentication Fix:**
   - ✅ Google OAuth flow works end-to-end
   - ✅ User accounts are created/updated in MongoDB
   - ✅ JWT tokens are generated and stored
   - ✅ Navigation reflects authentication state
   - ✅ Protected routes require authentication
   - ✅ Dashboard shows personalized content

3. **Integration:**
   - ✅ Only authenticated users can place orders
   - ✅ Orders are associated with user accounts
   - ✅ Order history is accessible in dashboard
   - ✅ All features work together seamlessly