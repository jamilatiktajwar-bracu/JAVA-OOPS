public class Developer extends Employee {
    public String language;
    public double finalSalary;

    public Developer(String name, double baseSalary, int hoursWorked, String language) {
        super(name, baseSalary, hoursWorked);
        this.language = language;
    }

    // Java hole $700 extra
    public void calculateSalary() {
        finalSalary = getBaseSalary();
        if (language.equals("Java")) {
            finalSalary += 700;
        }
    }

    public void displayInfo() {
        super.displayInfo();
        System.out.println("Language: " + language);
        System.out.println("Final Salary: $" + finalSalary);
    }
}
