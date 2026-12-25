public class PremiumRide extends Ride {
    public static int rideCount = 0;
    public int serviceCharge = 50;
    public boolean surge;
    public boolean discount = false;
    private String id;

    public PremiumRide(int distance, boolean surge) {
        super(distance);
        this.surge = surge;
        rideCount++;
        id = rideCount + "-" + distance;
    }

    public String getId() {
        return id;
    }

    // Fare calculate kora
    public double calculateFare() {
        double fare = super.calculateFare() + serviceCharge;
        if (surge) {
            fare += (fare * 20) / 100.0;
        }
        return fare;
    }

    // Discount soho fare
    public double calculateFare(int amount) {
        discount = true;
        return calculateFare() - amount;
    }

    public String toString() {
        return super.toString()
                + "\nID: " + id
                + "\nService Charge: " + serviceCharge + " TK"
                + "\nSurge: " + surge
                + "\nDiscount: " + discount;
    }
}
