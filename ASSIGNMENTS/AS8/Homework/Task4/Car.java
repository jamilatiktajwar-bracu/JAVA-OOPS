public class Car extends Vehicle {
    public static Car[] cars = new Car[100];
    public static int carCount = 0;
    public int seats;

    public Car(String model, int price, int seats) {
        super(model, price);
        this.seats = seats;
        cars[carCount] = this;
        carCount++;
        vehicleId = String.format("CAR%03d", carCount);
        System.out.println("Vehicle ID: " + vehicleId + " created");
    }

    public void vehicleDetail() {
        super.vehicleDetail();
        System.out.println("Type: Regular Car");
        System.out.println("Seats: " + seats);
    }

    public static void markAsSold(Car car) {
        car.sold = true;
    }

    // Shudhu available gari
    public static void showAllAvailableCars() {
        System.out.println("Total Car: " + carCount);
        System.out.println("Available Cars:");
        for (int i = 0; i < carCount; i++) {
            if (!cars[i].sold) {
                System.out.println(cars[i].vehicleId + " : " + cars[i].model);
            }
        }
    }

    // Shob gari
    public static void showAllCars() {
        System.out.println("Total Car: " + carCount);
        for (int i = 0; i < carCount; i++) {
            String status = "available";
            if (cars[i].sold) {
                status = "sold";
            }
            System.out.println(cars[i].vehicleId + " : " + cars[i].model + " - " + status);
        }
    }
}
