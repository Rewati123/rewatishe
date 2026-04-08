```mermaid
graph TB
    subgraph "User Interface"
        A[Vendor Dashboard] --> B[/vendor/delivery]
        B --> C[Shiprocket Card]
        B --> D[Custom Partner Card]
    end

    subgraph "API Layer"
        C --> E[POST /shiprocket/connect]
        C --> F[DELETE /shiprocket/disconnect]
        D --> G[POST /custom/create]
        D --> H[GET /custom/list]
        B --> I[GET /providers]
        E --> J[ShiprocketService]
    end

    subgraph "Shiprocket External API"
        J --> K[Login]
        J --> L[Get Profile]
        J --> M[Get Pickup Locations]
        J --> N[Create Order]
        J --> O[Track Shipment]
    end

    subgraph "Database Tables"
        E --> P[(shipping_providers)]
        E --> Q[(shiprocket_config)]
        G --> P
        G --> R[(custom_shipping_partners)]
        P --> S[(shipping_rates)]
        T[(orders)] --> U[(order_delivery)]
        P --> U
    end

    subgraph "Notification System"
        E --> V[create_notification_from_template]
        F --> V
        G --> V
        V --> W[(notification_templates)]
        V --> X[(notifications)]
        V --> Y[(notification_events)]
        X --> Z[User Preferences Check]
        Z --> AA[Channel Filter]
        AA --> AB[In-App]
        AA --> AC[Push]
        AA --> AD[Email]
        AA --> AE[SMS]
    end

    subgraph "Security Layer"
        E -.->|RLS| P
        E -.->|RLS| Q
        G -.->|RLS| R
        X -.->|RLS| AF[User Privacy]
    end

    style B fill:#ff6b9d
    style E fill:#4CAF50
    style F fill:#f44336
    style G fill:#2196F3
    style V fill:#FF9800
    style U fill:#9C27B0
```

# Vendor Delivery Management - System Architecture

## Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      VENDOR UI LAYER                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐   │
│  │  Dashboard   │  │   Delivery   │  │   Order Detail  │   │
│  │     Page     │─▶│     Page     │◀─│      Page       │   │
│  └──────────────┘  └──────────────┘  └─────────────────┘   │
│                           │                                   │
│           ┌───────────────┴───────────────┐                  │
│           │                               │                  │
│  ┌────────▼────────┐           ┌─────────▼────────┐         │
│  │   Shiprocket    │           │  Custom Partner  │         │
│  │   Connection    │           │   Management     │         │
│  └─────────────────┘           └──────────────────┘         │
│                                                               │
└───────────────────────────┬───────────────────────────────┬─┘
                            │                               │
                            ▼                               ▼
┌─────────────────────────────────────────────────────────────┐
│                        API LAYER                             │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────┐ │
│  │   Shiprocket   │  │     Custom     │  │   Providers   │ │
│  │   Endpoints    │  │   Endpoints    │  │   Endpoints   │ │
│  ├────────────────┤  ├────────────────┤  ├───────────────┤ │
│  │ • Connect      │  │ • Create       │  │ • List All    │ │
│  │ • Status       │  │ • List         │  │ • Get Details │ │
│  │ • Disconnect   │  │ • Update       │  │               │ │
│  └────────┬───────┘  └────────┬───────┘  └───────────────┘ │
│           │                   │                              │
└───────────┼───────────────────┼──────────────────────────────┘
            │                   │
            ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                   BUSINESS LOGIC LAYER                       │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         Shiprocket Service (shiprocket-service.js)      │ │
│  ├────────────────────────────────────────────────────────┤ │
│  │ • Authentication        • Rate Calculation              │ │
│  │ • Profile Management    • AWB Generation                │ │
│  │ • Order Creation        • Pickup Scheduling             │
│  │ • Shipment Tracking     • Label Generation              │ │
│  └────────────────────┬───────────────────────────────────┘ │
│                       │                                      │
│                       ▼                                      │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         Notification Service (Supabase RPC)            │ │
│  ├────────────────────────────────────────────────────────┤ │
│  │ • create_notification_from_template()                  │ │
│  │ • Check user preferences                               │ │
│  │ • Filter channels                                      │ │
│  │ • Create notification record                           │ │
│  │ • Log events                                           │ │
│  └────────────────────┬───────────────────────────────────┘ │
│                       │                                      │
└───────────────────────┼──────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE LAYER                            │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │    SHOPS       │  │    ORDERS       │  │    USERS     │ │
│  └────────┬───────┘  └────────┬────────┘  └──────┬───────┘ │
│           │                   │                   │          │
│           └───────┬───────────┴──────────┬────────┘          │
│                   │                      │                   │
│      ┌────────────▼──────────┐  ┌───────▼────────────┐      │
│      │ shipping_providers    │  │  order_delivery    │      │
│      │ ┌──────────────────┐  │  │  (EXTENDED)        │      │
│      │ │ • shiprocket     │  │  │ • shipping fields  │      │
│      │ │ • custom         │  │  │ • shiprocket_id    │      │
│      │ └──────────────────┘  │  │ • awb_code         │      │
│      └──┬────────────────┬───┘  └─────────────────────┘     │
│         │                │                                   │
│  ┌──────▼─────────┐  ┌──▼───────────────────┐              │
│  │ shiprocket_    │  │ custom_shipping_     │              │
│  │ config         │  │ partners             │              │
│  └────────────────┘  └──────────────────────┘              │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           NOTIFICATION TABLES                         │   │
│  ├──────────────────────────────────────────────────────┤   │
│  │ • notification_templates  (8 shipping templates)      │   │
│  │ • notifications          (user notifications)         │   │
│  │ • notification_events    (delivery tracking)          │   │
│  │ • notification_preferences (user settings)            │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              ROW LEVEL SECURITY                       │   │
│  ├──────────────────────────────────────────────────────┤   │
│  │ • Vendors see only their data                         │   │
│  │ • Service role for webhooks                           │   │
│  │ • Users see only their notifications                  │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                  EXTERNAL SERVICES                           │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────┐  ┌──────────────┐  ┌───────────────┐ │
│  │   Shiprocket     │  │  OneSignal   │  │  Email/SMS    │ │
│  │   API v2         │  │  (Push)      │  │  Service      │ │
│  │                  │  │              │  │               │ │
│  │ • 17+ Couriers   │  │ • Web Push   │  │ • Transactional│
│  │ • Rate API       │  │ • Mobile App │  │ • Promotional │
│  │ • Tracking       │  │              │  │               │ │
│  └──────────────────┘  └──────────────┘  └───────────────┘ │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow Examples

### 1. Connect Shiprocket Flow

```
Vendor clicks "Connect Shiprocket"
    ↓
Enter email & password
    ↓
POST /api/vendor/shipping/shiprocket/connect
    ↓
ShiprocketService.login(email, password)
    ↓
Get Shiprocket token & company info
    ↓
Save to shiprocket_config table
    ↓
Create shipping_provider record
    ↓
Call create_notification_from_template('shiprocket_connected')
    ↓
Check user preferences
    ↓
Create notification record
    ↓
Return success + notification
    ↓
UI updates to show connected state
    ↓
Notification appears in user's feed
```

### 2. Order Shipment Creation Flow (Future)

```
Customer places order
    ↓
Order saved to orders table
    ↓
Check shop's active shipping_provider
    ↓
If Shiprocket:
    ↓
    Create order via Shiprocket API
    ↓
    Get shipment_id and tracking
    ↓
    Update order_delivery with:
        • shipping_provider_id
        • shiprocket_order_id
        • shipment_id
        • tracking_number
    ↓
    Create notification: 'shipment_created'
    ↓
    Customer receives notification
```

### 3. Shipment Status Update Flow (Webhook - Future)

```
Shiprocket webhook POST to /api/webhooks/shiprocket
    ↓
Verify webhook signature
    ↓
Log to shipping_webhooks_log
    ↓
Find order_delivery by shipment_id
    ↓
Update delivery_status
    ↓
Add to status_history JSON
    ↓
Based on new status:
    • picked_up → 'shipment_picked_up'
    • in_transit → 'shipment_in_transit'
    • out_for_delivery → 'shipment_out_for_delivery'
    • delivered → 'shipment_delivered'
    ↓
Create notification from template
    ↓
Customer receives real-time update
```

## Key Integration Points

### ✅ Currently Implemented

1. **UI Components** - Complete vendor interface
2. **API Routes** - All CRUD operations
3. **Shiprocket Service** - Full API wrapper
4. **Database Schema** - Extended order_delivery
5. **Notification Templates** - 8 shipping events
6. **Notification Integration** - Connect/disconnect/add
7. **Security** - RLS on all tables
8. **Mobile UI** - Responsive design

### 🔄 Ready to Implement (Next Phase)

1. **Webhook Handler** - Process Shiprocket callbacks
2. **Auto-create Shipments** - On order placement
3. **Real-time Tracking** - Status updates
4. **Rate Calculator** - Show shipping costs
5. **Bulk Operations** - Multiple shipments
6. **Analytics Dashboard** - Shipping metrics

---

_This architecture supports the complete lifecycle of vendor delivery management from provider setup to customer delivery notifications._
